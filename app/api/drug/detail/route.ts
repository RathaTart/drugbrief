import { getStaticDrugDetail } from '../staticReports';
import type { DetailSectionKey } from '../staticReports';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_OPENROUTER_MODEL = 'openai/gpt-oss-20b';
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 55_000;
const CACHE_TTL_MS = 30 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 10;

const TRUSTED_DOMAINS = [
  'dailymed.nlm.nih.gov', 'medlineplus.gov', 'fda.gov', 'accessdata.fda.gov',
  'ndi.fda.moph.go.th', 'pharmacy.mahidol.ac.th', 'ema.europa.eu', 'who.int',
  'nhs.uk', 'nih.gov', 'mayoclinic.org', 'clevelandclinic.org', 'msdmanuals.com',
  'medsafe.govt.nz', 'tga.gov.au', 'healthdirect.gov.au', 'canada.ca',
];

const SECTION_KEYS = new Set<DetailSectionKey>([
  'generalInformation', 'mechanism', 'sideEffects', 'precautions', 'interactions', 'nursingConsiderations',
]);

type CacheEntry = { expiresAt: number; markdown: string; provider: string; model: string };
type RateBucket = { count: number; resetAt: number };
const detailCache = new Map<string, CacheEntry>();
const rateBuckets = new Map<string, RateBucket>();

class ProviderError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

function cleanText(value: unknown, max = 1800) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function cleanList(value: unknown, maxItems = 12) {
  return Array.isArray(value) ? value.map((item) => cleanText(item, 600)).filter(Boolean).slice(0, maxItems) : [];
}

function trustedUrl(value: unknown) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && TRUSTED_DOMAINS.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

function clientIp(request: Request) {
  return request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
}

function isRateLimited(ip: string) {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT;
}

function quotaLike(error: unknown) {
  return error instanceof ProviderError && (error.status === 402 || error.status === 429 || /quota|credits?|rate.?limit/i.test(error.message));
}

function openRouterMessage(data: Record<string, unknown>) {
  const choices = Array.isArray(data.choices) ? data.choices : [];
  const first = choices[0] && typeof choices[0] === 'object' ? choices[0] as Record<string, unknown> : {};
  const message = first.message && typeof first.message === 'object' ? first.message as Record<string, unknown> : {};
  return cleanText(message.content, 14_000);
}

async function runOpenRouter(apiKey: string, prompt: string, signal: AbortSignal) {
  const model = process.env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL;
  const response = await fetch(OPENROUTER_URL, {
    method: 'POST', signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.SITE_URL ?? 'https://ceftriaxone-drugbrief-thai.ratha-tart.chatgpt.site',
      'X-OpenRouter-Title': 'DrugBrief detail',
    },
    body: JSON.stringify({
      model, temperature: 0.1, max_tokens: 1800,
      reasoning: { effort: 'low', exclude: true },
      provider: { require_parameters: true, sort: 'price' },
      messages: [
        { role: 'system', content: 'You expand one drug-information section using only supplied evidence. Return clean Markdown only. Never browse, diagnose, prescribe, or provide patient-specific dosing. Cite factual claims with the supplied Markdown source links. Clearly state uncertainty when evidence is incomplete.' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  const data = await response.json() as Record<string, unknown>;
  if (!response.ok) {
    const error = data.error && typeof data.error === 'object' ? data.error as Record<string, unknown> : {};
    throw new ProviderError(cleanText(error.message, 350) || 'OpenRouter detail request failed', response.status);
  }
  const markdown = openRouterMessage(data);
  if (!markdown) throw new Error('OpenRouter returned no detail content');
  return { markdown, provider: 'OpenRouter', model: cleanText(data.model, 120) || model };
}

function geminiText(data: Record<string, unknown>) {
  const candidates = Array.isArray(data.candidates) ? data.candidates : [];
  const first = candidates[0] && typeof candidates[0] === 'object' ? candidates[0] as Record<string, unknown> : {};
  const content = first.content && typeof first.content === 'object' ? first.content as Record<string, unknown> : {};
  const parts = Array.isArray(content.parts) ? content.parts : [];
  return parts.map((part) => part && typeof part === 'object' ? cleanText((part as Record<string, unknown>).text, 14_000) : '').filter(Boolean).join('\n');
}

async function runGemini(apiKey: string, prompt: string, signal: AbortSignal) {
  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const response = await fetch(`${GEMINI_URL}/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: 'Expand one drug-information section using only supplied evidence. Return clean Markdown only. Never browse, diagnose, prescribe, or provide patient-specific dosing. Cite factual claims with the supplied Markdown source links. Clearly state uncertainty when evidence is incomplete.' }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 2200, thinkingConfig: { thinkingBudget: 0 } },
    }),
  });
  const data = await response.json() as Record<string, unknown>;
  if (!response.ok) {
    const error = data.error && typeof data.error === 'object' ? data.error as Record<string, unknown> : {};
    throw new ProviderError(cleanText(error.message, 350) || 'Gemini detail request failed', response.status);
  }
  const markdown = geminiText(data);
  if (!markdown) throw new Error('Gemini returned no detail content');
  return { markdown, provider: 'Google Gemini', model };
}

export async function POST(request: Request) {
  if ((Number(request.headers.get('content-length')) || 0) > 32_768) return json({ error: 'คำขอรายละเอียดมีขนาดใหญ่เกินไป' }, 413);
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return json({ error: 'รูปแบบคำขอไม่ถูกต้อง' }, 400);
  }

  const query = cleanText(body.query, 80).replace(/\s+/g, ' ');
  const language = body.language === 'en' ? 'en' : 'th';
  const audience = body.audience === 'public' ? 'public' : 'professional';
  const sectionKey = cleanText(body.sectionKey, 40) as DetailSectionKey;
  if (query.length < 2 || !SECTION_KEYS.has(sectionKey)) return json({ error: 'หัวข้อหรือชื่อยาไม่ถูกต้อง' }, 400);

  const staticMarkdown = getStaticDrugDetail(query, language, sectionKey);
  if (staticMarkdown) {
    return json({ markdown: staticMarkdown, cached: true, provider: 'DrugBrief static library', model: 'GPT-5.6 curated snapshot' });
  }

  const section = body.section && typeof body.section === 'object' ? body.section as Record<string, unknown> : {};
  const summary = cleanText(section.summary, 2200);
  const items = cleanList(section.items);
  const citationIds = new Set(cleanList(section.citationIds, 10));
  const rawSources = Array.isArray(body.sources) ? body.sources : [];
  const sources = rawSources.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const source = item as Record<string, unknown>;
    const id = cleanText(source.id, 20);
    if (!citationIds.has(id) || !trustedUrl(source.url)) return [];
    return [{ id, title: cleanText(source.title, 250), url: cleanText(source.url, 2000), excerpt: cleanText(source.excerpt, 1200) }];
  }).slice(0, 10);
  if (!summary || sources.length === 0) return json({ error: 'ไม่มีหลักฐานเดิมเพียงพอสำหรับขยายหัวข้อนี้' }, 422);

  const cacheKey = JSON.stringify([query.toLowerCase(), language, audience, sectionKey, summary, items, sources]);
  const cached = detailCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return json({ ...cached, cached: true });
  if (isRateLimited(clientIp(request))) return json({ error: 'เปิดรายละเอียดบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่' }, 429);

  const sourceText = sources.map((source) => `[${source.id}](${source.url}) ${source.title}\n${source.excerpt}`).join('\n\n');
  const sectionNames: Record<DetailSectionKey, string> = {
    generalInformation: 'general drug information', mechanism: 'mechanism of action', sideEffects: 'side effects and urgent warning signs',
    precautions: 'important precautions', interactions: 'interactions and checks', nursingConsiderations: 'healthcare practice considerations',
  };
  const prompt = `Drug: ${JSON.stringify(query)}\nAudience: ${audience}\nOutput language: ${language === 'th' ? 'Thai' : 'English'}\nSection: ${sectionNames[sectionKey]}\n\nCURRENT SHORT SUMMARY:\n${summary}\n\nCURRENT POINTS:\n${items.join('\n')}\n\nALREADY-COLLECTED EVIDENCE (do not search beyond it):\n${sourceText}\n\nWrite a detailed but concise Markdown explanation with useful headings and bullet lists. Every factual paragraph or bullet must cite one or more supplied sources using the exact Markdown links. Do not invent missing details. Do not give a patient-specific dose or treatment instruction.`;

  const openRouterKey = process.env.OPENROUTER_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!openRouterKey && !geminiKey) return json({ error: 'เว็บไซต์ยังไม่ได้เชื่อมต่อผู้ให้บริการ AI' }, 503);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    let result;
    if (openRouterKey) {
      try {
        result = await runOpenRouter(openRouterKey, prompt, controller.signal);
      } catch (error) {
        if (!geminiKey || !quotaLike(error)) throw error;
        result = await runGemini(geminiKey, prompt, controller.signal);
      }
    } else {
      result = await runGemini(geminiKey as string, prompt, controller.signal);
    }
    const entry = { ...result, expiresAt: Date.now() + CACHE_TTL_MS };
    detailCache.set(cacheKey, entry);
    if (detailCache.size > 200) detailCache.delete(detailCache.keys().next().value as string);
    return json({ ...result, cached: false });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return json({ error: 'สร้างรายละเอียดนานเกินไป กรุณาลองใหม่' }, 504);
    console.error('Drug detail failed:', error instanceof Error ? error.message : 'Unknown error');
    return json({ error: quotaLike(error) ? 'โควตาผู้ให้บริการ AI ไม่เพียงพอ กรุณาลองใหม่ภายหลัง' : 'ไม่สามารถสร้างรายละเอียดได้ กรุณาลองใหม่' }, quotaLike(error) ? 429 : 500);
  } finally {
    clearTimeout(timeout);
  }
}
