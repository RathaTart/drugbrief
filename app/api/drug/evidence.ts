const RXNAV_BASE = 'https://rxnav.nlm.nih.gov/REST';
const DAILYMED_BASE = 'https://dailymed.nlm.nih.gov/dailymed/services/v2';
const OPENFDA_LABEL_URL = 'https://api.fda.gov/drug/label.json';
const MEDLINEPLUS_URL = 'https://connect.medlineplus.gov/service';
const PUBMED_BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const EUROPE_PMC_URL = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
const CLINICAL_TRIALS_URL = 'https://clinicaltrials.gov/api/v2/studies';

const MAX_SOURCE_EVIDENCE = 6_000;

export type EvidenceSource = {
  id: string;
  title: string;
  url: string;
  publisher: string;
  excerpt: string;
  evidence?: string;
  category?: 'identity' | 'label' | 'patient' | 'paper' | 'trial';
};

export type DrugEvidenceBundle = {
  query: string;
  canonicalName: string;
  rxcui: string;
  aliases: string[];
  sources: EvidenceSource[];
  providers: string[];
  routes: string[];
};

/**
 * Proposes English generic-name candidates for a query the drug databases cannot
 * resolve (Thai script, local brand names). The candidates are only a lookup key:
 * every candidate must still resolve in RxNorm before any evidence is gathered,
 * so an incorrect guess yields no report rather than an unsourced one.
 */
export type NameResolver = (query: string, signal: AbortSignal) => Promise<string[]>;

function cleanText(value: unknown, max = MAX_SOURCE_EVIDENCE) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

function cleanArray(value: unknown, maxItems = 12) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => cleanText(item, 500)).filter(Boolean).slice(0, maxItems);
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function comparable(value: unknown) {
  return cleanText(value, 2_000).toLocaleLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
}

function unique(values: string[]) {
  return [...new Set(values.map((value) => cleanText(value, 180)).filter(Boolean))];
}

// Canonicalizes route strings from different sources (openFDA is upper-case like
// "INTRAVENOUS"; RxNorm dose-form names embed the route in mixed case) so the same
// route from two sources dedupes into one entry instead of two near-identical ones.
function normalizeRoute(value: string) {
  const trimmed = cleanText(value, 60);
  if (!trimmed) return '';
  return trimmed.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

// RxNorm dose-form names (from Semantic Clinical Drug concepts) embed the route as
// part of the form, e.g. "Morphine Sulfate 10 MG Oral Tablet" or "... Injectable
// Solution". This maps the common phrases to a canonical route so a drug's full set
// of marketed routes can be recovered even when only one product label was sampled.
const ROUTE_KEYWORD_PATTERNS: Array<{ pattern: RegExp; route: string }> = [
  { pattern: /sublingual/i, route: 'Sublingual' },
  { pattern: /buccal/i, route: 'Buccal' },
  { pattern: /\boral\b|chewable/i, route: 'Oral' },
  { pattern: /prefilled syringe|injectable|injection|\bcartridge\b/i, route: 'Injection' },
  { pattern: /epidural/i, route: 'Epidural' },
  { pattern: /intrathecal/i, route: 'Intrathecal' },
  { pattern: /rectal/i, route: 'Rectal' },
  { pattern: /vaginal/i, route: 'Vaginal' },
  { pattern: /transdermal/i, route: 'Transdermal' },
  { pattern: /topical|cutaneous/i, route: 'Topical' },
  { pattern: /ophthalmic/i, route: 'Ophthalmic' },
  { pattern: /\botic\b/i, route: 'Otic' },
  { pattern: /nasal/i, route: 'Nasal' },
  { pattern: /inhal/i, route: 'Inhalation' },
];

function routesFromDoseFormNames(names: string[]) {
  const routes = new Set<string>();
  for (const name of names) {
    for (const { pattern, route } of ROUTE_KEYWORD_PATTERNS) {
      if (pattern.test(name)) routes.add(route);
    }
  }
  return [...routes];
}

function decodeXml(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, decimal: string) => String.fromCodePoint(Number.parseInt(decimal, 10)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'");
}

function stripMarkup(value: unknown, max = MAX_SOURCE_EVIDENCE) {
  if (typeof value !== 'string') return '';
  return cleanText(decodeXml(value.replace(/<\/?(?:br|p|paragraph|item|li)\b[^>]*>/gi, ' ').replace(/<[^>]+>/g, ' ')), max);
}

function listField(value: unknown) {
  if (Array.isArray(value)) return cleanArray(value, 6).join(' ');
  return cleanText(value, 1_500);
}

function withParams(base: string, params: Record<string, string | undefined>) {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  return url;
}

async function fetchJson(url: URL | string, signal: AbortSignal) {
  const response = await fetch(url, {
    signal,
    headers: { Accept: 'application/json', 'User-Agent': 'DrugBrief/1.0' },
  });
  if (!response.ok) throw new Error(`Evidence API returned ${response.status}`);
  return await response.json() as Record<string, unknown>;
}

async function fetchText(url: URL | string, signal: AbortSignal) {
  const response = await fetch(url, {
    signal,
    headers: { Accept: 'application/xml,text/xml;q=0.9,*/*;q=0.1', 'User-Agent': 'DrugBrief/1.0' },
  });
  if (!response.ok) throw new Error(`Evidence API returned ${response.status}`);
  return await response.text();
}

async function lookupRxcui(name: string, signal: AbortSignal) {
  const term = cleanText(name, 120);
  if (!term) return '';
  try {
    const exact = await fetchJson(withParams(`${RXNAV_BASE}/rxcui.json`, { name: term, search: '2' }), signal);
    const found = cleanText(array(record(exact.idGroup).rxnormId)[0], 30);
    if (found) return found;
  } catch {
    // The approximate endpoint below is the intended fallback.
  }
  try {
    const approximate = await fetchJson(withParams(`${RXNAV_BASE}/approximateTerm.json`, {
      term,
      maxEntries: '3',
      option: '1',
    }), signal);
    const candidate = array(record(approximate.approximateGroup).candidate)[0];
    return cleanText(record(candidate).rxcui, 30);
  } catch {
    return '';
  }
}

async function resolveRxNorm(query: string, signal: AbortSignal, resolveAlias?: NameResolver) {
  let rxcui = await lookupRxcui(query, signal);
  let matchedName = query;

  // Thai script and local brand names are absent from RxNorm. Translate the query to
  // English generic candidates and accept only one the database itself confirms.
  if (!rxcui && resolveAlias) {
    let candidates: string[] = [];
    try {
      candidates = await resolveAlias(query, signal);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error;
      console.warn('Drug name translation unavailable:', error instanceof Error ? error.message : 'Unknown error');
    }
    for (const candidate of unique(candidates).slice(0, 4)) {
      if (comparable(candidate) === comparable(query)) continue;
      rxcui = await lookupRxcui(candidate, signal);
      if (rxcui) {
        matchedName = candidate;
        break;
      }
    }
  }
  if (!rxcui) return { rxcui: '', canonicalName: query, aliases: [query], ingredients: [] as string[], source: null };

  const [propertiesResult, relatedResult] = await Promise.allSettled([
    fetchJson(`${RXNAV_BASE}/rxcui/${encodeURIComponent(rxcui)}/properties.json`, signal),
    fetchJson(withParams(`${RXNAV_BASE}/rxcui/${encodeURIComponent(rxcui)}/related.json`, { tty: 'IN+PIN+MIN+BN' }), signal),
  ]);
  const properties = propertiesResult.status === 'fulfilled' ? record(propertiesResult.value.properties) : {};
  const canonicalName = cleanText(properties.name, 180) || matchedName;
  const relatedGroups = relatedResult.status === 'fulfilled'
    ? array(record(record(relatedResult.value.relatedGroup).conceptGroup))
    : [];
  const relatedNames: string[] = [];
  const ingredients: string[] = [];
  for (const groupValue of relatedGroups) {
    const group = record(groupValue);
    const tty = cleanText(group.tty, 12);
    for (const conceptValue of array(record(group.conceptProperties).conceptProperty)) {
      const name = cleanText(record(conceptValue).name, 180);
      if (!name) continue;
      relatedNames.push(name);
      if (['IN', 'PIN', 'MIN'].includes(tty)) ingredients.push(name);
    }
  }
  const aliases = unique([matchedName, canonicalName, ...ingredients, ...relatedNames]).slice(0, 16);
  const sourceUrl = `${RXNAV_BASE}/rxcui/${encodeURIComponent(rxcui)}/properties.json`;
  const evidence = `RxNorm concept RXCUI ${rxcui}. Preferred name: ${canonicalName}. Ingredient names: ${unique(ingredients).join(', ') || 'not separately listed'}. Related names: ${aliases.join(', ')}.`;
  return {
    rxcui,
    canonicalName,
    aliases,
    ingredients: unique(ingredients),
    source: {
      id: '',
      title: `RxNorm concept: ${canonicalName}`,
      url: sourceUrl,
      publisher: 'U.S. National Library of Medicine · RxNorm',
      excerpt: evidence,
      evidence,
      category: 'identity' as const,
    },
  };
}

// A single FDA label only covers one marketed product (e.g. one oral formulation),
// so relying on it alone under-reports a drug's real routes of administration.
// RxNorm's Semantic Clinical Drug concepts enumerate every marketed formulation for
// the ingredient, giving a comprehensive route list independent of which one product
// label happened to be sampled.
async function fetchRxNormRoutes(rxcui: string, signal: AbortSignal): Promise<string[]> {
  if (!rxcui) return [];
  try {
    const related = await fetchJson(
      withParams(`${RXNAV_BASE}/rxcui/${encodeURIComponent(rxcui)}/related.json`, { tty: 'SCD+SBD' }),
      signal,
    );
    const groups = array(record(record(related.relatedGroup).conceptGroup));
    const names: string[] = [];
    for (const groupValue of groups) {
      for (const conceptValue of array(record(record(groupValue).conceptProperties).conceptProperty)) {
        const name = cleanText(record(conceptValue).name, 180);
        if (name) names.push(name);
      }
    }
    return routesFromDoseFormNames(names);
  } catch {
    return [];
  }
}

function labelSearchName(query: string, canonicalName: string, ingredients: string[]) {
  const ingredient = ingredients.find((name) => comparable(name) !== comparable(query));
  const candidate = ingredient || canonicalName || query;
  return cleanText(candidate.replace(/\s+\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml).*$/i, ''), 120) || query;
}

async function fetchOpenFda(labelName: string, signal: AbortSignal): Promise<{ source: EvidenceSource; routes: string[] } | null> {
  const apiKey = cleanText(process.env.OPENFDA_API_KEY, 300);
  const expressions = [
    `openfda.generic_name:"${labelName.replace(/["\\]/g, ' ')}"`,
    `openfda.brand_name:"${labelName.replace(/["\\]/g, ' ')}"`,
  ];
  let data: Record<string, unknown> | null = null;
  let publicUrl = '';
  for (const search of expressions) {
    // Fetch enough results to cover a drug's different marketed formulations (e.g. oral
    // and injectable), not just the single best-documented label, so routes below can
    // be aggregated across all of them instead of only the label picked for narrative text.
    const publicRequest = withParams(OPENFDA_LABEL_URL, { search, limit: '10' });
    const request = withParams(OPENFDA_LABEL_URL, { search, limit: '10', api_key: apiKey || undefined });
    try {
      data = await fetchJson(request, signal);
      publicUrl = publicRequest.toString();
      if (array(data.results).length) break;
    } catch {
      data = null;
    }
  }
  const results = array(data?.results);
  if (!results.length) return null;
  const routes = [...new Set(
    results.flatMap((item) => cleanArray(record(record(item).openfda).route, 5)).map(normalizeRoute).filter(Boolean),
  )];
  const scored = results.map((item) => {
    const label = record(item);
    const score = ['indications_and_usage', 'purpose', 'warnings', 'warnings_and_cautions', 'adverse_reactions', 'drug_interactions', 'clinical_pharmacology']
      .reduce((sum, field) => sum + (listField(label[field]) ? 1 : 0), 0);
    return { label, score };
  }).sort((a, b) => b.score - a.score);
  const label = scored[0].label;
  const openfda = record(label.openfda);
  const generic = cleanArray(openfda.generic_name, 4).join(', ') || labelName;
  const brands = cleanArray(openfda.brand_name, 6).join(', ');
  const evidenceParts = [
    `Generic name: ${generic}.`,
    brands ? `Brand names in this label: ${brands}.` : '',
    cleanArray(openfda.pharm_class_epc, 5).length ? `Pharmacologic class: ${cleanArray(openfda.pharm_class_epc, 5).join(', ')}.` : '',
    cleanArray(openfda.route, 5).length ? `Routes: ${cleanArray(openfda.route, 5).join(', ')}.` : '',
    `INDICATIONS/PURPOSE: ${listField(label.indications_and_usage) || listField(label.purpose)}`,
    `MECHANISM/CLINICAL PHARMACOLOGY: ${listField(label.mechanism_of_action) || listField(label.clinical_pharmacology)}`,
    `CONTRAINDICATIONS: ${listField(label.contraindications)}`,
    `WARNINGS: ${listField(label.boxed_warning)} ${listField(label.warnings_and_cautions)} ${listField(label.warnings)}`,
    `ADVERSE REACTIONS: ${listField(label.adverse_reactions)}`,
    `DRUG INTERACTIONS: ${listField(label.drug_interactions)}`,
    `DOSAGE FORMS/STRENGTHS: ${listField(label.dosage_forms_and_strengths)}`,
    `SPECIFIC POPULATIONS: ${listField(label.use_in_specific_populations)}`,
  ].filter((part) => part.replace(/^[A-Z/ ]+:\s*/, '').trim()).join('\n');
  const evidence = cleanText(evidenceParts, MAX_SOURCE_EVIDENCE);
  const setId = cleanText(label.set_id, 80) || cleanArray(openfda.spl_set_id, 1)[0];
  const title = brands ? `${generic} — FDA product label (${brands.split(',')[0]})` : `${generic} — FDA product label`;
  return {
    source: {
      id: '',
      title,
      url: setId ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}` : publicUrl,
      publisher: 'U.S. Food and Drug Administration · openFDA',
      excerpt: cleanText(evidence, 950),
      evidence,
      category: 'label',
    },
    routes,
  };
}

function extractDailyMedSections(xml: string) {
  const relevant = /indications|usage|purpose|uses|clinical pharmacology|mechanism|warnings|contraindications|adverse reactions|drug interactions|dosage forms|active ingredient|pregnancy|pediatric|geriatric|nursing/i;
  const sections = xml.match(/<section\b[\s\S]*?<\/section>/gi) ?? [];
  const selected: string[] = [];
  for (const section of sections) {
    const displayName = decodeXml(section.match(/displayName="([^"]+)"/i)?.[1] ?? '');
    const title = stripMarkup(section.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '', 300);
    if (!relevant.test(`${displayName} ${title}`)) continue;
    const body = stripMarkup(section.match(/<text\b[^>]*>([\s\S]*?)<\/text>/i)?.[1] ?? section, 1_400);
    if (body) selected.push(`${title || displayName}: ${body}`);
    if (selected.join('\n').length >= MAX_SOURCE_EVIDENCE) break;
  }
  return cleanText(selected.join('\n'), MAX_SOURCE_EVIDENCE);
}

async function fetchDailyMed(labelName: string, signal: AbortSignal): Promise<EvidenceSource | null> {
  const listingUrl = withParams(`${DAILYMED_BASE}/spls.json`, { drug_name: labelName, pagesize: '5' });
  const listing = await fetchJson(listingUrl, signal);
  const items = array(listing.data).map(record);
  if (!items.length) return null;
  const exactKey = comparable(labelName);
  const selected = items.find((item) => comparable(item.title).includes(exactKey)) ?? items[0];
  const setid = cleanText(selected.setid, 80);
  if (!setid) return null;
  const xml = await fetchText(`${DAILYMED_BASE}/spls/${encodeURIComponent(setid)}.xml`, signal);
  const sections = extractDailyMedSections(xml);
  if (!sections) return null;
  const title = cleanText(selected.title, 280) || `${labelName} drug label`;
  const published = cleanText(selected.published_date, 80);
  const evidence = cleanText(`DailyMed label: ${title}. Published: ${published}.\n${sections}`, MAX_SOURCE_EVIDENCE);
  return {
    id: '',
    title,
    url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setid)}`,
    publisher: 'U.S. National Library of Medicine · DailyMed',
    excerpt: cleanText(evidence, 950),
    evidence,
    category: 'label',
  };
}

async function fetchMedlinePlus(rxcui: string, signal: AbortSignal): Promise<EvidenceSource | null> {
  if (!rxcui) return null;
  const url = withParams(MEDLINEPLUS_URL, {
    'mainSearchCriteria.v.cs': '2.16.840.1.113883.6.88',
    'mainSearchCriteria.v.c': rxcui,
    knowledgeResponseType: 'application/json',
  });
  const data = await fetchJson(url, signal);
  const entryValue = record(data.feed).entry;
  const entry = record(Array.isArray(entryValue) ? entryValue[0] : entryValue);
  const title = cleanText(record(entry.title)._value, 220);
  const summary = stripMarkup(record(entry.summary)._value, 3_500);
  const links = array(entry.link).map(record);
  const pageUrl = cleanText((links.find((link) => link.rel === 'alternate') ?? links[0])?.href, 2_000);
  if (!title || !summary || !pageUrl) return null;
  return {
    id: '',
    title: `${title} — patient drug information`,
    url: pageUrl,
    publisher: 'U.S. National Library of Medicine · MedlinePlus',
    excerpt: cleanText(summary, 950),
    evidence: summary,
    category: 'patient',
  };
}

function ncbiParams() {
  return {
    api_key: cleanText(process.env.NCBI_API_KEY, 300) || undefined,
    email: cleanText(process.env.NCBI_CONTACT_EMAIL, 300) || undefined,
    tool: 'drugbrief',
  };
}

async function fetchRecentPapers(labelName: string, signal: AbortSignal): Promise<EvidenceSource[]> {
  const safeName = labelName.replace(/["\[\]()]/g, ' ').trim();
  if (!safeName) return [];
  const term = `(${safeName}[Title/Abstract]) AND (review[Publication Type] OR meta-analysis[Publication Type] OR systematic review[Title/Abstract])`;
  const searchUrl = withParams(`${PUBMED_BASE}/esearch.fcgi`, {
    db: 'pubmed',
    term,
    sort: 'pub date',
    retmode: 'json',
    retmax: '6',
    ...ncbiParams(),
  });
  const search = await fetchJson(searchUrl, signal);
  const ids = cleanArray(record(search.esearchresult).idlist, 6).filter((id) => /^\d+$/.test(id));
  if (!ids.length) return [];
  const pmcQuery = `EXT_ID:(${ids.join(' OR ')}) AND SRC:MED`;
  const pmcUrl = withParams(EUROPE_PMC_URL, {
    query: pmcQuery,
    pageSize: '6',
    resultType: 'core',
    format: 'json',
  });
  const pmc = await fetchJson(pmcUrl, signal);
  const aliases = [comparable(labelName)];
  const results = array(record(pmc.resultList).result).map(record).filter((paper) => {
    const text = comparable(`${paper.title ?? ''} ${paper.abstractText ?? ''}`);
    return aliases.some((alias) => alias.length >= 4 && text.includes(alias));
  });
  const rank = (paper: Record<string, unknown>) => {
    const types = cleanArray(record(paper.pubTypeList).pubType, 12).join(' ').toLowerCase();
    if (types.includes('meta-analysis')) return 4;
    if (types.includes('systematic review')) return 3;
    if (types.includes('review')) return 2;
    return 1;
  };
  return results.sort((a, b) => rank(b) - rank(a)).slice(0, 3).flatMap((paper) => {
    const pmid = cleanText(paper.pmid ?? paper.id, 30);
    const title = cleanText(paper.title, 350);
    const abstract = stripMarkup(paper.abstractText, 4_800);
    if (!pmid || !title || !abstract) return [];
    const journal = cleanText(paper.journalTitle, 180);
    const date = cleanText(paper.firstPublicationDate ?? paper.firstIndexDate, 40);
    const types = cleanArray(record(paper.pubTypeList).pubType, 8).join(', ');
    const evidence = cleanText(`Paper title: ${title}. Journal: ${journal}. Publication date: ${date}. Publication type: ${types}. Abstract: ${abstract}`, MAX_SOURCE_EVIDENCE);
    return [{
      id: '',
      title,
      url: `https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(pmid)}/`,
      publisher: journal ? `PubMed · ${journal}` : 'PubMed',
      excerpt: cleanText(`${date}${types ? ` · ${types}` : ''} — ${abstract}`, 950),
      evidence,
      category: 'paper' as const,
    }];
  });
}

async function fetchClinicalTrial(labelName: string, signal: AbortSignal): Promise<EvidenceSource | null> {
  const url = withParams(CLINICAL_TRIALS_URL, { 'query.intr': labelName, pageSize: '5', format: 'json' });
  const data = await fetchJson(url, signal);
  const studies = array(data.studies).map(record);
  const nameKey = comparable(labelName);
  const candidates = studies.filter((study) => {
    const protocol = record(study.protocolSection);
    const arms = record(protocol.armsInterventionsModule);
    const names = array(arms.interventions).map((item) => cleanText(record(item).name, 180)).join(' ');
    return comparable(names).includes(nameKey);
  });
  const study = candidates[0];
  if (!study) return null;
  const protocol = record(study.protocolSection);
  const identification = record(protocol.identificationModule);
  const statusModule = record(protocol.statusModule);
  const design = record(protocol.designModule);
  const description = record(protocol.descriptionModule);
  const conditions = record(protocol.conditionsModule);
  const nctId = cleanText(identification.nctId, 30);
  const title = cleanText(identification.briefTitle, 350);
  if (!nctId || !title) return null;
  const evidence = cleanText([
    `Clinical trial ${nctId}: ${title}.`,
    `Status: ${cleanText(statusModule.overallStatus, 80)}.`,
    `Phases: ${cleanArray(design.phases, 6).join(', ')}.`,
    `Conditions: ${cleanArray(conditions.conditions, 8).join(', ')}.`,
    `Summary: ${cleanText(description.briefSummary, 2_000)}.`,
    `Last update posted: ${cleanText(record(statusModule.lastUpdatePostDateStruct).date, 60)}.`,
    'A clinical-trial record describes research and must not be treated as proof of an approved indication or established benefit.',
  ].join(' '), 4_000);
  return {
    id: '',
    title: `${title} (${nctId})`,
    url: `https://clinicaltrials.gov/study/${encodeURIComponent(nctId)}`,
    publisher: 'U.S. National Library of Medicine · ClinicalTrials.gov',
    excerpt: cleanText(evidence, 950),
    evidence,
    category: 'trial',
  };
}

function dedupeSources(sources: EvidenceSource[]) {
  const seen = new Set<string>();
  return sources.flatMap((source) => {
    const key = source.url.replace(/[?#].*$/, '').toLowerCase();
    if (!source.url || seen.has(key)) return [];
    seen.add(key);
    return [{ ...source, id: `S${seen.size}` }];
  }).slice(0, 10);
}

export async function collectDrugEvidence(
  query: string,
  signal: AbortSignal,
  resolveAlias?: NameResolver,
): Promise<DrugEvidenceBundle> {
  const identity = await resolveRxNorm(query, signal, resolveAlias);
  const lookupName = identity.rxcui ? identity.canonicalName : query;
  const labelName = labelSearchName(lookupName, identity.canonicalName, identity.ingredients);
  const [openFda, ...tasks] = await Promise.allSettled([
    fetchOpenFda(labelName, signal),
    fetchDailyMed(labelName, signal),
    fetchMedlinePlus(identity.rxcui, signal),
    fetchRecentPapers(labelName, signal),
    fetchClinicalTrial(labelName, signal),
    fetchRxNormRoutes(identity.rxcui, signal),
  ]);
  const [dailyMed, medlinePlus, papers, clinicalTrial, rxNormRoutes] = tasks;

  const sources: EvidenceSource[] = identity.source ? [identity.source] : [];
  const providers: string[] = identity.source ? ['RxNorm'] : [];
  const routes = new Set<string>();

  if (openFda.status === 'fulfilled' && openFda.value) {
    sources.push(openFda.value.source);
    providers.push('openFDA');
    openFda.value.routes.forEach((route) => routes.add(route));
  } else if (openFda.status === 'rejected') {
    console.warn('Drug evidence API unavailable:', 'openFDA', openFda.reason instanceof Error ? openFda.reason.message : 'Unknown error');
  }
  if (rxNormRoutes.status === 'fulfilled') {
    rxNormRoutes.value.forEach((route) => routes.add(route));
  }

  const providerNames = ['DailyMed', 'MedlinePlus', 'PubMed + Europe PMC', 'ClinicalTrials.gov'];
  for (const [index, result] of [dailyMed, medlinePlus, papers, clinicalTrial].entries()) {
    if (result.status !== 'fulfilled') {
      console.warn('Drug evidence API unavailable:', providerNames[index], result.reason instanceof Error ? result.reason.message : 'Unknown error');
      continue;
    }
    const values = Array.isArray(result.value) ? result.value : result.value ? [result.value] : [];
    if (values.length) {
      sources.push(...values);
      providers.push(providerNames[index]);
    }
  }

  return {
    query,
    canonicalName: identity.canonicalName || labelName,
    rxcui: identity.rxcui,
    aliases: identity.aliases,
    sources: dedupeSources(sources),
    providers,
    routes: [...routes],
  };
}

export function evidenceForModel(source: EvidenceSource) {
  return cleanText(source.evidence || source.excerpt, MAX_SOURCE_EVIDENCE);
}
