'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Source = { id: string; title: string; url: string; publisher: string; excerpt: string };
type ReportSection = { summary: string; items: string[]; citationIds: string[] };
type DrugReport = {
  canonicalName: string;
  thaiName: string;
  alternateNames: string[];
  overview: string;
  quickFacts: { drugClass: string; forms: string[]; routes: string[]; useForViruses: string };
  generalInformation: ReportSection;
  mechanism: ReportSection;
  sideEffects: { common: string[]; serious: string[]; citationIds: string[] };
  precautions: ReportSection;
  interactions: ReportSection;
  nursingConsiderations: ReportSection;
  limitations: string;
  sources: Source[];
};
type ResultMeta = {
  query: string;
  generatedAt: string;
  model: string;
  provider: string;
  searchedWeb: boolean;
  usage?: { promptTokens: number; completionTokens: number; reasoningTokens: number; totalTokens: number; webSearchRequests: number; costUsd: number | null };
};
type DetailSectionKey = 'generalInformation' | 'mechanism' | 'sideEffects' | 'precautions' | 'interactions' | 'nursingConsiderations';
type DetailResult = { markdown: string; cached: boolean; provider: string; model: string; searchedWeb?: boolean };

const examples = ['Ceftriaxone', 'Paracetamol', 'Amoxicillin'];

function normalizeSourceMarkdown(value: string) {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+(#{1,6}[ \t]+)/g, '\n\n$1')
    .replace(/[ \t]+((?:references?|แหล่งอ้างอิง)\s*:)/gi, '\n\n**$1** ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function SourceMarkdown({ content }: { content: string }) {
  return (
    <blockquote className="source-excerpt">
      <b className="source-excerpt-label">หลักฐานที่ใช้สรุป</b>
      <div className="source-markdown">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
            img: ({ alt }) => <span className="source-image-placeholder">[ภาพ: {alt || 'ไม่มีคำอธิบาย'}]</span>,
          }}
        >
          {normalizeSourceMarkdown(content)}
        </ReactMarkdown>
      </div>
    </blockquote>
  );
}

function DetailMarkdown({ content }: { content: string }) {
  return (
    <div className="detail-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
          img: ({ alt }) => <span className="detail-image-placeholder">[ภาพ: {alt || 'ไม่มีคำอธิบาย'}]</span>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function CitationPills({ ids, sources }: { ids: string[]; sources: Source[] }) {
  const available = ids.map((id) => sources.find((source) => source.id === id)).filter((source): source is Source => Boolean(source));
  if (!available.length) return null;
  return <span className="citation-pills" aria-label="แหล่งอ้างอิง">{available.map((source) => <a key={source.id} href={`#source-${source.id}`} title={`ดูข้อความสนับสนุนจาก ${source.title}`}>{source.id.replace('S', '')}</a>)}</span>;
}

function ReportSectionView({ number, eyebrow, title, sectionKey, section, sources, onDetails }: { number: string; eyebrow: string; title: string; sectionKey: DetailSectionKey; section: ReportSection; sources: Source[]; onDetails: (section: DetailSectionKey) => void }) {
  return (
    <section className="report-section">
      <div className="section-heading"><span>{number}</span><div className="section-title"><small>{eyebrow}</small><h2>{title}</h2></div><button className="detail-trigger" type="button" onClick={() => onDetails(sectionKey)}>ดูรายละเอียด <i>↗</i></button></div>
      {section.summary && <p className="section-summary">{section.summary} <CitationPills ids={section.citationIds} sources={sources} /></p>}
      {section.items.length > 0 && <ul className="detail-list">{section.items.map((item, index) => <li key={`${number}-${index}`}><i>✓</i><span>{item}</span></li>)}</ul>}
    </section>
  );
}

export default function DrugSearch() {
  const [query, setQuery] = useState('');
  const [audience, setAudience] = useState<'professional' | 'public'>('professional');
  const [language, setLanguage] = useState<'th' | 'en'>('th');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState<DrugReport | null>(null);
  const [meta, setMeta] = useState<ResultMeta | null>(null);
  const [confirmSection, setConfirmSection] = useState<DetailSectionKey | null>(null);
  const [activeDetail, setActiveDetail] = useState<DetailSectionKey | null>(null);
  const [detailResult, setDetailResult] = useState<DetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailCache, setDetailCache] = useState<Record<string, DetailResult>>({});
  const controllerRef = useRef<AbortController | null>(null);
  const detailControllerRef = useRef<AbortController | null>(null);

  const detailTitles: Record<DetailSectionKey, string> = {
    generalInformation: 'ข้อมูลทั่วไปของยา',
    mechanism: 'กลไกการออกฤทธิ์',
    sideEffects: 'ผลข้างเคียงและสัญญาณอันตราย',
    precautions: 'ข้อควรระวังสำคัญ',
    interactions: 'ปฏิกิริยาระหว่างยา',
    nursingConsiderations: 'ข้อพิจารณาสำหรับบุคลากรสุขภาพ',
  };

  function cacheKey(sectionKey: DetailSectionKey) {
    return ['static-three-v1', meta?.query ?? query, meta?.generatedAt ?? '', language, audience, sectionKey].join('|');
  }

  function sectionPayload(sectionKey: DetailSectionKey) {
    if (!report) return { summary: '', items: [], citationIds: [] };
    if (sectionKey === 'sideEffects') {
      return {
        summary: language === 'th' ? 'ผลข้างเคียงที่พบบ่อยและอาการอันตรายที่ต้องประเมินอย่างเร่งด่วน' : 'Common adverse effects and serious warning signs requiring urgent assessment',
        items: [
          ...report.sideEffects.common.map((item) => `${language === 'th' ? 'พบบ่อย' : 'Common'}: ${item}`),
          ...report.sideEffects.serious.map((item) => `${language === 'th' ? 'รุนแรง' : 'Serious'}: ${item}`),
        ],
        citationIds: report.sideEffects.citationIds,
      };
    }
    return report[sectionKey];
  }

  function askForDetails(sectionKey: DetailSectionKey) {
    setDetailError('');
    setConfirmSection(sectionKey);
  }

  function closeDetail() {
    detailControllerRef.current?.abort();
    setActiveDetail(null);
    setDetailLoading(false);
    setDetailError('');
    setDetailResult(null);
  }

  async function confirmDetails() {
    if (!confirmSection || !report || !meta) return;
    const sectionKey = confirmSection;
    const key = cacheKey(sectionKey);
    setConfirmSection(null);
    setActiveDetail(sectionKey);
    setDetailError('');

    let cached = detailCache[key];
    if (!cached) {
      try {
        const stored = window.sessionStorage.getItem(`drugbrief-detail:${key}`);
        if (stored) cached = JSON.parse(stored) as DetailResult;
      } catch {
        // Session storage is best-effort; in-memory caching still works.
      }
    }
    if (cached) {
      setDetailResult({ ...cached, cached: true });
      setDetailCache((current) => ({ ...current, [key]: cached as DetailResult }));
      return;
    }

    const controller = new AbortController();
    detailControllerRef.current = controller;
    setDetailLoading(true);
    setDetailResult(null);
    try {
      const response = await fetch('/api/drug/detail', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: meta.query,
          language,
          audience,
          sectionKey,
          section: sectionPayload(sectionKey),
          sources: report.sources,
        }),
      });
      const data = await response.json() as DetailResult & { error?: string };
      if (!response.ok || !data.markdown) throw new Error(data.error || 'ไม่สามารถสร้างรายละเอียดได้');
      const result = { markdown: data.markdown, cached: data.cached, provider: data.provider, model: data.model, searchedWeb: data.searchedWeb };
      setDetailResult(result);
      setDetailCache((current) => ({ ...current, [key]: result }));
      try {
        window.sessionStorage.setItem(`drugbrief-detail:${key}`, JSON.stringify(result));
      } catch {
        // Session storage is optional.
      }
    } catch (detailRequestError) {
      if (detailRequestError instanceof Error && detailRequestError.name === 'AbortError') return;
      setDetailError(detailRequestError instanceof Error ? detailRequestError.message : 'ไม่สามารถสร้างรายละเอียดได้');
    } finally {
      if (detailControllerRef.current === controller) setDetailLoading(false);
    }
  }

  async function runSearch(name = query) {
    const normalized = name.trim();
    if (normalized.length < 2) {
      setError('กรุณากรอกชื่อยาอย่างน้อย 2 ตัวอักษร');
      return;
    }
    controllerRef.current?.abort();
    detailControllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError('');
    setReport(null);
    setMeta(null);
    setConfirmSection(null);
    setActiveDetail(null);
    setDetailResult(null);
    setDetailError('');

    try {
      const response = await fetch('/api/drug', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: normalized, audience, language }),
      });
      const data = await response.json() as { report?: DrugReport; meta?: ResultMeta; error?: string };
      if (!response.ok || !data.report || !data.meta) throw new Error(data.error || 'ไม่สามารถค้นข้อมูลยาได้');
      setReport(data.report);
      setMeta(data.meta);
      window.setTimeout(() => document.getElementById('report')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (searchError) {
      if (searchError instanceof Error && searchError.name === 'AbortError') return;
      setError(searchError instanceof Error ? searchError.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่');
    } finally {
      if (controllerRef.current === controller) setLoading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runSearch();
  }

  function selectExample(name: string) {
    setQuery(name);
    void runSearch(name);
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="#top" aria-label="DrugBrief หน้าหลัก">
          <span className="brand-mark">+</span>
          <span><strong>DrugBrief</strong><small>ข้อมูลยาที่อ่านง่ายและตรวจสอบแหล่งได้</small></span>
        </a>
        <span className="trust-pill"><i /> AI-assisted · แหล่งข้อมูลทางการ</span>
      </header>

      <main id="top">
        <section className="search-hero">
          <div className="hero-copy">
            <p className="kicker">DRUG INFORMATION SEARCH</p>
            <h1>ค้นข้อมูลยา<br /><em>ก่อนให้ยาอย่างมั่นใจ</em></h1>
            <p className="hero-lead">พิมพ์ชื่อสามัญหรือชื่อการค้า ระบบจะค้นแหล่งข้อมูลทางการและสรุปเป็นภาษาไทย พร้อมลิงก์อ้างอิงที่ตรวจสอบได้</p>
            <div className="scope-note"><span>i</span><p><b>ขอบเขต:</b> ให้ข้อมูลทั่วไปเกี่ยวกับยา ไม่ให้คำวินิจฉัยหรือคำแนะนำขนาดยาเฉพาะบุคคล</p></div>
          </div>

          <form className="search-panel" onSubmit={submit}>
            <label htmlFor="drug-name">ชื่อยาที่ต้องการค้นหา</label>
            <div className="search-row">
              <input id="drug-name" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="เช่น Ceftriaxone, Paracetamol..." autoComplete="off" maxLength={80} disabled={loading} />
              <button type="submit" disabled={loading}>{loading ? 'กำลังค้น...' : <>ค้นข้อมูลยา <span>→</span></>}</button>
            </div>

            <div className="search-options">
              <fieldset><legend>สำหรับ</legend><label><input type="radio" name="audience" checked={audience === 'professional'} onChange={() => setAudience('professional')} /> บุคลากรสุขภาพ</label><label><input type="radio" name="audience" checked={audience === 'public'} onChange={() => setAudience('public')} /> บุคคลทั่วไป</label></fieldset>
              <label className="language-select">ภาษา<select value={language} onChange={(event) => setLanguage(event.target.value as 'th' | 'en')}><option value="th">ไทย</option><option value="en">English</option></select></label>
            </div>

            <div className="examples"><span>ลองค้นหา</span>{examples.map((name) => <button type="button" key={name} disabled={loading} onClick={() => selectExample(name)}>{name}</button>)}</div>
            <p className="privacy-note">ไม่ควรกรอกชื่อผู้ป่วย เลขโรงพยาบาล หรือข้อมูลส่วนบุคคล</p>
          </form>
        </section>

        {error && <section className="error-banner" role="alert"><span>!</span><div><strong>ยังแสดงรายงานไม่ได้</strong><p>{error}</p></div><button type="button" onClick={() => setError('')} aria-label="ปิดข้อความ">×</button></section>}

        {loading && <section className="loading-card" aria-live="polite"><div className="loader-ring" /><div><strong>กำลังค้นและตรวจสอบข้อมูล “{query}”</strong><p>ค้นแหล่งข้อมูลทางการ → อ่านข้อมูลล่าสุด → สร้างรายงานพร้อมอ้างอิง</p><div className="loading-line"><i /></div></div></section>}

        {!loading && !report && <section className="feature-strip" aria-label="จุดเด่น">
          <article><span>01</span><div><strong>ค้นจากแหล่งที่เชื่อถือได้</strong><p>จำกัดการค้นหาไปยังหน่วยงานยาและสุขภาพ</p></div></article>
          <article><span>02</span><div><strong>สรุปเป็นหัวข้อสำคัญ</strong><p>ข้อมูลทั่วไป กลไก ผลข้างเคียง และข้อควรระวัง</p></div></article>
          <article><span>03</span><div><strong>ตรวจสอบย้อนกลับได้</strong><p>แสดงลิงก์อ้างอิงและวันที่ค้นข้อมูลทุกครั้ง</p></div></article>
        </section>}

        {report && meta && <article className="report-wrap" id="report">
          <div className="report-toolbar"><a href="#top">← ค้นหายาอื่น</a><span><i /> {meta.searchedWeb ? 'ค้นเว็บและตรวจความเกี่ยวข้องแล้ว' : 'รายงานคงที่ · ไม่เรียก AI'} · {new Date(meta.generatedAt).toLocaleString(language === 'th' ? 'th-TH' : 'en-US', { dateStyle: 'medium' })}</span></div>

          <header className="report-hero">
            <div><p className="report-kicker">DRUG REPORT · {audience === 'professional' ? 'HEALTHCARE' : 'PUBLIC'}</p><h1>{report.canonicalName}</h1>{report.thaiName && <p className="report-thai">{report.thaiName}</p>}<p className="report-overview">{report.overview} <CitationPills ids={report.generalInformation.citationIds} sources={report.sources} /></p>{report.alternateNames.length > 0 && <p className="aliases"><b>ชื่ออื่น:</b> {report.alternateNames.join(', ')}</p>}</div>
            <aside className="fact-card">
              <div><span>กลุ่มยา</span><strong>{report.quickFacts.drugClass || 'ไม่พบข้อมูล'}</strong></div>
              <div><span>รูปแบบ</span><strong>{report.quickFacts.forms.join(' · ') || 'ไม่พบข้อมูล'}</strong></div>
              <div><span>ทางให้ยา</span><strong>{report.quickFacts.routes.join(' · ') || 'ไม่พบข้อมูล'}</strong></div>
              <div><span>ใช้กับไวรัส?</span><strong>{report.quickFacts.useForViruses || 'ไม่พบข้อมูล'}</strong></div>
            </aside>
          </header>

          <div className="medical-warning"><span>!</span><p><b>ตรวจสอบก่อนนำไปใช้:</b> {meta.searchedWeb ? "ข้อมูลนี้สร้างด้วย AI จากแหล่งอ้างอิง ใช้เพื่อช่วยค้นข้อมูลเท่านั้น" : "ข้อมูลนี้เป็นรายงานคงที่ที่จัดทำจากแหล่งอ้างอิง ใช้เพื่อช่วยค้นข้อมูลเท่านั้น"} ต้องตรวจฉลากผลิตภัณฑ์ คำสั่งยา และแนวทางของสถานพยาบาลทุกครั้ง</p></div>

          <div className="report-body">
            <ReportSectionView number="01" eyebrow="GENERAL INFORMATION" title="ข้อมูลทั่วไปของยานี้" sectionKey="generalInformation" section={report.generalInformation} sources={report.sources} onDetails={askForDetails} />
            <ReportSectionView number="02" eyebrow="HOW IT WORKS" title="กลไกการออกฤทธิ์" sectionKey="mechanism" section={report.mechanism} sources={report.sources} onDetails={askForDetails} />

            <section className="report-section">
              <div className="section-heading"><span>03</span><div className="section-title"><small>SIDE EFFECTS</small><h2>ผลข้างเคียงที่ควรสังเกต</h2></div><button className="detail-trigger" type="button" onClick={() => askForDetails('sideEffects')}>ดูรายละเอียด <i>↗</i></button></div>
              <div className="effect-grid">
                <div className="effect-box common-effect"><div><strong>พบบ่อย / ควรเฝ้าดู</strong><CitationPills ids={report.sideEffects.citationIds} sources={report.sources} /></div><ul>{report.sideEffects.common.map((item, index) => <li key={`common-${index}`}>{item}</li>)}</ul></div>
                <div className="effect-box serious-effect"><div><strong>อาการอันตราย / ขอความช่วยเหลือ</strong><CitationPills ids={report.sideEffects.citationIds} sources={report.sources} /></div><ul>{report.sideEffects.serious.map((item, index) => <li key={`serious-${index}`}>{item}</li>)}</ul></div>
              </div>
            </section>

            <ReportSectionView number="04" eyebrow="PRECAUTIONS" title="ข้อควรระวังสำคัญ" sectionKey="precautions" section={report.precautions} sources={report.sources} onDetails={askForDetails} />
            <ReportSectionView number="05" eyebrow="INTERACTIONS" title="ปฏิกิริยาระหว่างยาและสิ่งที่ต้องตรวจสอบ" sectionKey="interactions" section={report.interactions} sources={report.sources} onDetails={askForDetails} />
            {audience === 'professional' && <ReportSectionView number="06" eyebrow="FOR PRACTICE" title="ข้อพิจารณาสำหรับบุคลากรสุขภาพ" sectionKey="nursingConsiderations" section={report.nursingConsiderations} sources={report.sources} onDetails={askForDetails} />}

            {report.limitations && <aside className="limitations"><strong>ข้อจำกัดของรายงานนี้</strong><p>{report.limitations}</p></aside>}

            <section className="source-section">
              <div className="source-heading"><small>REFERENCES &amp; EVIDENCE</small><h2>แหล่งข้อมูลและหลักฐานสนับสนุน</h2><p>แสดงเฉพาะแหล่งที่ตรงกับชื่อยาหรือตัวยาสำคัญ กรุณาเปิดต้นฉบับเพื่อตรวจสอบบริบทเต็มก่อนใช้งาน</p></div>
              <ol>{report.sources.map((source, index) => <li key={source.id} id={`source-${source.id}`}><span>{index + 1}</span><div><strong>{source.title}</strong><small>{source.publisher}</small>{source.excerpt && <SourceMarkdown content={source.excerpt} />}</div><a href={source.url} target="_blank" rel="noreferrer">เปิดต้นฉบับ ↗</a></li>)}</ol>
            </section>

            <p className="model-note">สร้างผ่าน {meta.provider} · {meta.model}{meta.usage?.totalTokens ? ` · ${meta.usage.totalTokens.toLocaleString()} tokens` : ''} · ตรวจสอบข้อมูลกับเอกสารกำกับยาและผู้เชี่ยวชาญก่อนใช้งานจริง</p>
          </div>
        </article>}
      </main>

      {confirmSection && report && meta && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmSection(null); }}>
        <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-detail-title">
          <button className="modal-close" type="button" onClick={() => setConfirmSection(null)} aria-label="ปิด">×</button>
          <span className="dialog-icon">i</span>
          <p className="dialog-kicker">FULL DETAIL</p>
          <h2 id="confirm-detail-title">ต้องการดูรายละเอียดหัวข้อนี้หรือไม่?</h2>
          <p>{meta.searchedWeb ? `ระบบจะค้นข้อมูลเพิ่มเติมเฉพาะหัวข้อ “${detailTitles[confirmSection]}” จากแหล่งที่เชื่อถือได้ แล้วสรุปเป็น Markdown พร้อมลิงก์อ้างอิง` : `ระบบจะแสดงรายละเอียดคงที่ของหัวข้อ “${detailTitles[confirmSection]}” จากชุดข้อมูลที่จัดเตรียมไว้`}</p>
          <div className="token-note"><strong>{detailCache[cacheKey(confirmSection)] ? 'มีข้อมูลในแคชแล้ว' : meta.searchedWeb ? 'ครั้งแรกจะค้นข้อมูลเพิ่มและใช้โทเคน' : 'รายละเอียดคงที่ ไม่เรียก AI และไม่ใช้โทเคน'}</strong><span>{meta.searchedWeb ? 'ผลลัพธ์จะบันทึกในแคชของเว็บไซต์ เมื่อเปิดซ้ำจะไม่ค้นหรือสร้างใหม่' : 'Ceftriaxone, Paracetamol และ Amoxicillin ใช้รายละเอียดเดิมทุกครั้ง'}</span></div>
          <div className="dialog-actions"><button type="button" className="secondary-action" onClick={() => setConfirmSection(null)}>ยกเลิก</button><button type="button" className="primary-action" onClick={() => void confirmDetails()}>ยืนยัน ดูรายละเอียด</button></div>
        </section>
      </div>}

      {activeDetail && <div className="modal-backdrop detail-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDetail(); }}>
        <section className="detail-dialog" role="dialog" aria-modal="true" aria-labelledby="detail-dialog-title">
          <header className="detail-dialog-header"><div><p>FULL DETAIL · MARKDOWN</p><h2 id="detail-dialog-title">{detailTitles[activeDetail]}</h2>{report && <span>{report.canonicalName}</span>}</div><button className="modal-close" type="button" onClick={closeDetail} aria-label="ปิด">×</button></header>
          <div className="detail-dialog-body">
            {detailLoading && <div className="detail-loading" aria-live="polite"><div className="loader-ring" /><strong>กำลังค้นและสรุปรายละเอียดหัวข้อนี้...</strong><p>ค้นเฉพาะแหล่งข้อมูลทางการและแหล่งสุขภาพที่เชื่อถือได้</p></div>}
            {detailError && <div className="detail-error" role="alert"><strong>ยังสร้างรายละเอียดไม่ได้</strong><p>{detailError}</p><button type="button" onClick={() => { setActiveDetail(null); setConfirmSection(activeDetail); }}>ลองอีกครั้ง</button></div>}
            {detailResult && <DetailMarkdown content={detailResult.markdown} />}
          </div>
          {detailResult && <footer className="detail-dialog-footer"><span>{detailResult.provider === 'DrugBrief static library' ? 'รายละเอียดคงที่ · ไม่เรียก AI' : detailResult.cached ? 'ใช้ข้อมูลจากแคชของเว็บไซต์' : 'ค้นใหม่และบันทึกในแคชของเว็บไซต์แล้ว'}</span><small>{detailResult.provider} · {detailResult.model}</small></footer>}
        </section>
      </div>}

      <footer className="app-footer"><strong>DrugBrief</strong><p>เครื่องมือช่วยค้นข้อมูล ไม่แทนคำสั่งแพทย์ เอกสารกำกับยา หรือการประเมินของเภสัชกร</p></footer>
    </div>
  );
}
