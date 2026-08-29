'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Image from 'next/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Source = { id: string; title: string; url: string; publisher: string; excerpt: string };
type ReportSection = { summary: string; items: string[]; citationIds: string[] };
type DrugReport = {
  canonicalName: string; thaiName: string; alternateNames: string[]; overview: string;
  quickFacts: { drugClass: string; forms: string[]; routes: string[]; useForViruses: string };
  generalInformation: ReportSection; mechanism: ReportSection;
  sideEffects: { common: string[]; serious: string[]; citationIds: string[] };
  precautions: ReportSection; interactions: ReportSection; nursingConsiderations: ReportSection;
  limitations: string; sources: Source[];
};
type ResultMeta = { query: string; generatedAt: string; searchedWeb: boolean };
type DetailSectionKey = 'generalInformation' | 'mechanism' | 'sideEffects' | 'precautions' | 'interactions';
type DetailResult = { markdown: string };

const examples = ['Paracetamol', 'Ibuprofen', 'Amoxicillin'];
const loadingSteps = ['ตรวจสอบชื่อยา', 'ค้นข้อมูลจากแหล่งที่เชื่อถือได้', 'เปรียบเทียบข้อมูลสำคัญ', 'เรียบเรียงคำตอบภาษาไทย'];
const detailTitles: Record<DetailSectionKey, string> = {
  generalInformation: 'ข้อมูลทั่วไปของยา', mechanism: 'ยานี้ออกฤทธิ์อย่างไร',
  sideEffects: 'ผลข้างเคียงและอาการอันตราย', precautions: 'ข้อควรระวังสำคัญ',
  interactions: 'สิ่งที่อาจเกิดปฏิกิริยากับยา',
};

function normalizeSourceMarkdown(value: string) {
  return value.replace(/\r\n?/g, '\n').replace(/[ \t]+(#{1,6}[ \t]+)/g, '\n\n$1').replace(/\n{3,}/g, '\n\n').trim();
}

function Markdown({ content, className }: { content: string; className: string }) {
  return <div className={className}><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
    img: ({ alt }) => <span>[ภาพ: {alt || 'ไม่มีคำอธิบาย'}]</span>,
  }}>{content}</ReactMarkdown></div>;
}

function CitationPills({ ids, sources }: { ids: string[]; sources: Source[] }) {
  const available = ids.map((id) => sources.find((source) => source.id === id)).filter((source): source is Source => Boolean(source));
  if (!available.length) return null;
  return <span className="citation-pills" aria-label="แหล่งอ้างอิง">{available.map((source) => <a key={source.id} href={`#source-${source.id}`} title={`ดูแหล่งข้อมูล ${source.title}`}>{source.id.replace('S', '')}</a>)}</span>;
}

function ReportSectionView({ number, eyebrow, title, sectionKey, section, sources, onDetails }: {
  number: string; eyebrow: string; title: string; sectionKey: DetailSectionKey; section: ReportSection; sources: Source[]; onDetails: (section: DetailSectionKey) => void;
}) {
  return <section className="report-section">
    <div className="section-heading"><span>{number}</span><div className="section-title"><small>{eyebrow}</small><h2>{title}</h2></div><button className="detail-trigger" type="button" onClick={() => onDetails(sectionKey)}>อ่านเพิ่มเติม <i>→</i></button></div>
    {section.summary && <p className="section-summary">{section.summary} <CitationPills ids={section.citationIds} sources={sources} /></p>}
    {section.items.length > 0 && <ul className="detail-list">{section.items.map((item, index) => <li key={`${number}-${index}`}><i>✓</i><span>{item}</span></li>)}</ul>}
  </section>;
}

export default function DrugSearch() {
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [loading, setLoading] = useState(false);
  const [loadingSeconds, setLoadingSeconds] = useState(0);
  const [error, setError] = useState('');
  const [report, setReport] = useState<DrugReport | null>(null);
  const [meta, setMeta] = useState<ResultMeta | null>(null);
  const [confirmSection, setConfirmSection] = useState<DetailSectionKey | null>(null);
  const [activeDetail, setActiveDetail] = useState<DetailSectionKey | null>(null);
  const [detailResult, setDetailResult] = useState<DetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailMemory, setDetailMemory] = useState<Record<string, DetailResult>>({});
  const controllerRef = useRef<AbortController | null>(null);
  const detailControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => setLoadingSeconds((seconds) => seconds + 1), 1000);
    return () => window.clearInterval(timer);
  }, [loading]);

  const loadingStage = loadingSeconds < 5 ? 0 : loadingSeconds < 15 ? 1 : loadingSeconds < 30 ? 2 : 3;

  function sectionPayload(sectionKey: DetailSectionKey) {
    if (!report) return { summary: '', items: [], citationIds: [] };
    if (sectionKey === 'sideEffects') return {
      summary: 'ผลข้างเคียงที่พบบ่อยและอาการอันตรายที่ควรขอความช่วยเหลือทันที',
      items: [...report.sideEffects.common.map((item) => `อาการที่อาจพบ: ${item}`), ...report.sideEffects.serious.map((item) => `อาการอันตราย: ${item}`)],
      citationIds: report.sideEffects.citationIds,
    };
    return report[sectionKey];
  }

  async function runSearch(name = query) {
    const normalized = name.trim();
    if (normalized.length < 2) { setError('กรุณากรอกชื่อยาอย่างน้อย 2 ตัวอักษร'); return; }
    controllerRef.current?.abort(); detailControllerRef.current?.abort();
    const controller = new AbortController(); controllerRef.current = controller;
    setLoadingSeconds(0); setLoading(true); setError(''); setReport(null); setMeta(null); setConfirmSection(null); setActiveDetail(null); setDetailResult(null); setDetailError('');
    try {
      const response = await fetch('/api/drug', { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: normalized, audience: 'public', language: 'th' }) });
      const data = await response.json() as { report?: DrugReport; meta?: ResultMeta; error?: string };
      if (!response.ok || !data.report || !data.meta) throw new Error(data.error || 'ไม่สามารถค้นข้อมูลยาได้');
      setReport(data.report); setMeta(data.meta);
      window.setTimeout(() => document.getElementById('report')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (requestError) {
      if (requestError instanceof Error && requestError.name === 'AbortError') return;
      setError(requestError instanceof Error ? requestError.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่');
    } finally { if (controllerRef.current === controller) setLoading(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void runSearch(); }
  function selectExample(name: string) { setQuery(name); void runSearch(name); }
  function closeDetail() { detailControllerRef.current?.abort(); setActiveDetail(null); setDetailLoading(false); setDetailError(''); setDetailResult(null); }

  async function confirmDetails() {
    if (!confirmSection || !report || !meta) return;
    const sectionKey = confirmSection; const key = `${meta.query}|${sectionKey}`;
    setConfirmSection(null); setActiveDetail(sectionKey); setDetailError('');
    if (detailMemory[key]) { setDetailResult(detailMemory[key]); return; }
    const controller = new AbortController(); detailControllerRef.current = controller; setDetailLoading(true); setDetailResult(null);
    try {
      const response = await fetch('/api/drug/detail', { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: meta.query, language: 'th', audience: 'public', sectionKey, section: sectionPayload(sectionKey), sources: report.sources }) });
      const data = await response.json() as DetailResult & { error?: string };
      if (!response.ok || !data.markdown) throw new Error(data.error || 'ไม่สามารถเตรียมข้อมูลเพิ่มเติมได้');
      const result = { markdown: data.markdown }; setDetailResult(result); setDetailMemory((current) => ({ ...current, [key]: result }));
    } catch (requestError) {
      if (requestError instanceof Error && requestError.name === 'AbortError') return;
      setDetailError(requestError instanceof Error ? requestError.message : 'ไม่สามารถเตรียมข้อมูลเพิ่มเติมได้');
    } finally { if (detailControllerRef.current === controller) setDetailLoading(false); }
  }

  return <div className="app-shell" data-theme={theme}>
    <header className="app-header">
      <a className="brand" href="#top" aria-label="DrugBrief หน้าหลัก"><span className="brand-mark">+</span><span><strong>DrugBrief</strong><small>ข้อมูลยา ภาษาไทย อ่านเข้าใจง่าย</small></span></a>
      <div className="header-actions"><span className="privacy-pill"><i /> ไม่ติดตามผู้ใช้งาน</span><button className="theme-toggle" type="button" onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} aria-label={theme === 'light' ? 'เปลี่ยนเป็นโหมดมืด' : 'เปลี่ยนเป็นโหมดสว่าง'}><span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span><b>{theme === 'light' ? 'โหมดมืด' : 'โหมดสว่าง'}</b></button></div>
    </header>

    <main id="top">
      <section className="search-hero">
        <div className="hero-copy"><p className="kicker">ค้นข้อมูลยาแบบเข้าใจง่าย</p><h1>รู้จักยาที่คุณใช้<br /><em>จากแหล่งข้อมูลที่ตรวจสอบได้</em></h1><p className="hero-lead">พิมพ์ชื่อยาที่ต้องการ ระบบจะรวบรวมข้อมูลสำคัญและสรุปเป็นภาษาไทย พร้อมแหล่งอ้างอิงให้กดอ่านต่อ</p><div className="scope-note"><span>i</span><p><b>โปรดทราบ</b> เว็บไซต์นี้ให้ข้อมูลทั่วไป ไม่ใช้แทนคำแนะนำจากแพทย์หรือเภสัชกร และไม่แนะนำให้เปลี่ยนหรือหยุดยาด้วยตนเอง</p></div></div>
        <form className="search-panel" onSubmit={submit}><label htmlFor="drug-name">ชื่อยาที่ต้องการค้นหา</label><div className="search-row"><input id="drug-name" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="เช่น Ibuprofen หรือ Paracetamol" autoComplete="off" maxLength={80} disabled={loading} /><button type="submit" disabled={loading}>{loading ? 'กำลังค้นข้อมูล' : <>ค้นข้อมูลยา <span>→</span></>}</button></div><div className="examples"><span>ตัวอย่าง</span>{examples.map((name) => <button type="button" key={name} disabled={loading} onClick={() => selectExample(name)}>{name}</button>)}</div><p className="privacy-note"><span>✓</span> เราไม่ติดตามว่าใครเป็นผู้ค้นหา และไม่ควรกรอกชื่อผู้ป่วยหรือข้อมูลส่วนบุคคล</p></form>
      </section>

      {error && <section className="error-banner" role="alert"><span>!</span><div><strong>ยังแสดงข้อมูลไม่ได้</strong><p>{error}</p></div><button type="button" onClick={() => setError('')} aria-label="ปิดข้อความ">×</button></section>}
      {loading && <section className="loading-card" aria-live="polite"><div className="loading-orbit"><span>+</span><i /><i /><i /></div><div className="loading-content"><p className="loading-kicker">กำลังเตรียมข้อมูลให้คุณ</p><h2>กำลังค้นข้อมูล “{query}”</h2><p className="wait-message">ขั้นตอนนี้อาจใช้เวลาประมาณ 30–90 วินาที กรุณารอสักครู่และอย่าปิดหน้านี้</p><ol className="progress-steps">{loadingSteps.map((step, index) => <li key={step} className={index < loadingStage ? 'done' : index === loadingStage ? 'active' : ''}><span>{index < loadingStage ? '✓' : index + 1}</span><b>{step}</b>{index === loadingStage && <i />}</li>)}</ol></div></section>}

      {!loading && !report && <section className="feature-strip" aria-label="จุดเด่น"><article><span>01</span><div><strong>ข้อมูลจากแหล่งที่เชื่อถือได้</strong><p>รวบรวมจากฐานข้อมูลยา หน่วยงานสุขภาพ และงานวิจัย</p></div></article><article><span>02</span><div><strong>อ่านง่าย เป็นภาษาไทย</strong><p>สรุปสิ่งสำคัญโดยหลีกเลี่ยงศัพท์เทคนิคที่ไม่จำเป็น</p></div></article><article><span>03</span><div><strong>กดดูแหล่งข้อมูลได้</strong><p>ทุกคำตอบมีแหล่งอ้างอิงให้ตรวจสอบเพิ่มเติม</p></div></article></section>}

      {report && meta && <article className="report-wrap" id="report"><div className="medical-warning ai-caution"><span>!</span><p><b>ก่อนอ่านข้อมูลนี้</b> เนื้อหาทั้งหมดสร้างโดยระบบ AI จากฐานข้อมูลสาธารณะโดยอัตโนมัติ อาจมีข้อผิดพลาด ตกหล่น หรือไม่ครบถ้วน กรุณาศึกษาและตรวจสอบกับแหล่งข้อมูลต้นฉบับหรือผู้เชี่ยวชาญก่อนเชื่อถือหรือนำไปใช้</p></div><div className="report-toolbar"><a href="#top">← ค้นหายาอื่น</a><span><i /> เตรียมข้อมูลเมื่อ {new Date(meta.generatedAt).toLocaleString('th-TH', { dateStyle: 'medium' })}</span></div><header className="report-hero"><div><p className="report-kicker">ข้อมูลยาสำหรับบุคคลทั่วไป</p><h1>{report.canonicalName}</h1>{report.thaiName && <p className="report-thai">{report.thaiName}</p>}<p className="report-overview">{report.overview} <CitationPills ids={report.generalInformation.citationIds} sources={report.sources} /></p>{report.alternateNames.length > 0 && <p className="aliases"><b>ชื่ออื่นที่อาจพบ:</b> {report.alternateNames.join(', ')}</p>}</div><aside className="fact-card"><div><span>กลุ่มยา</span><strong>{report.quickFacts.drugClass || 'ไม่พบข้อมูล'}</strong></div><div><span>รูปแบบยา</span><strong>{report.quickFacts.forms.join(' · ') || 'ไม่พบข้อมูล'}</strong></div><div><span>วิธีใช้ยา</span><strong>{report.quickFacts.routes.join(' · ') || 'ไม่พบข้อมูล'}</strong></div><div><span>ใช้กับไวรัส?</span><strong>{report.quickFacts.useForViruses || 'ไม่พบข้อมูล'}</strong></div></aside></header><div className="medical-warning"><span>!</span><p><b>เพื่อความปลอดภัย</b> ข้อมูลนี้ใช้เพื่อช่วยทำความเข้าใจยาเท่านั้น หากมีอาการผิดปกติ สงสัยแพ้ยา หรือไม่แน่ใจเรื่องการใช้ยา กรุณาปรึกษาแพทย์หรือเภสัชกร</p></div><div className="report-body">
        <ReportSectionView number="01" eyebrow="ทำความรู้จักยา" title="ข้อมูลทั่วไปของยานี้" sectionKey="generalInformation" section={report.generalInformation} sources={report.sources} onDetails={setConfirmSection} />
        <ReportSectionView number="02" eyebrow="ยาทำงานอย่างไร" title="การออกฤทธิ์ของยา" sectionKey="mechanism" section={report.mechanism} sources={report.sources} onDetails={setConfirmSection} />
        <section className="report-section"><div className="section-heading"><span>03</span><div className="section-title"><small>สิ่งที่ควรสังเกต</small><h2>ผลข้างเคียงที่อาจเกิดขึ้น</h2></div><button className="detail-trigger" type="button" onClick={() => setConfirmSection('sideEffects')}>อ่านเพิ่มเติม <i>→</i></button></div><div className="effect-grid"><div className="effect-box common-effect"><div><strong>อาการที่อาจพบ</strong><CitationPills ids={report.sideEffects.citationIds} sources={report.sources} /></div><ul>{report.sideEffects.common.map((item, index) => <li key={`common-${index}`}>{item}</li>)}</ul></div><div className="effect-box serious-effect"><div><strong>อาการอันตราย ควรขอความช่วยเหลือ</strong><CitationPills ids={report.sideEffects.citationIds} sources={report.sources} /></div><ul>{report.sideEffects.serious.map((item, index) => <li key={`serious-${index}`}>{item}</li>)}</ul></div></div></section>
        <ReportSectionView number="04" eyebrow="ใช้ยาอย่างปลอดภัย" title="ข้อควรระวังสำคัญ" sectionKey="precautions" section={report.precautions} sources={report.sources} onDetails={setConfirmSection} />
        <ReportSectionView number="05" eyebrow="ยาหรืออาหารที่อาจมีผล" title="สิ่งที่อาจเกิดปฏิกิริยากับยา" sectionKey="interactions" section={report.interactions} sources={report.sources} onDetails={setConfirmSection} />
        {report.limitations && <aside className="limitations"><strong>ข้อมูลที่อาจยังไม่ครอบคลุม</strong><p>{report.limitations}</p></aside>}
        <section className="source-section"><div className="source-heading"><small>ตรวจสอบข้อมูลเพิ่มเติม</small><h2>แหล่งข้อมูลที่ใช้</h2><p>คุณสามารถกดเปิดแหล่งข้อมูลต้นฉบับเพื่ออ่านรายละเอียดเพิ่มเติมได้</p></div><ol>{report.sources.map((source, index) => <li key={source.id} id={`source-${source.id}`}><span>{index + 1}</span><div><strong>{source.title}</strong><small>{source.publisher}</small>{source.excerpt && <blockquote className="source-excerpt"><b>ข้อความสำคัญจากแหล่งข้อมูล</b><Markdown content={normalizeSourceMarkdown(source.excerpt)} className="source-markdown" /></blockquote>}</div><a href={source.url} target="_blank" rel="noreferrer">เปิดแหล่งข้อมูล ↗</a></li>)}</ol></section>
        <p className="model-note">ข้อมูลอาจไม่ครอบคลุมทุกกรณี กรุณาตรวจสอบฉลากยาและปรึกษาผู้เชี่ยวชาญก่อนนำไปใช้</p>
      </div></article>}
    </main>

    {confirmSection && report && meta && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmSection(null); }}><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-detail-title"><button className="modal-close" type="button" onClick={() => setConfirmSection(null)} aria-label="ปิด">×</button><span className="dialog-icon">i</span><p className="dialog-kicker">อ่านข้อมูลเพิ่มเติม</p><h2 id="confirm-detail-title">ต้องการอ่าน “{detailTitles[confirmSection]}” เพิ่มเติมไหม?</h2><p>ระบบจะรวบรวมข้อมูลเฉพาะหัวข้อนี้จากแหล่งที่เชื่อถือได้ อาจใช้เวลาสักครู่ กรุณารอจนกว่าข้อมูลจะแสดงครบ</p><div className="dialog-actions"><button type="button" className="secondary-action" onClick={() => setConfirmSection(null)}>ไว้ทีหลัง</button><button type="button" className="primary-action" onClick={() => void confirmDetails()}>อ่านเพิ่มเติม</button></div></section></div>}
    {activeDetail && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDetail(); }}><section className="detail-dialog" role="dialog" aria-modal="true" aria-labelledby="detail-dialog-title"><header className="detail-dialog-header"><div><p>ข้อมูลเพิ่มเติม</p><h2 id="detail-dialog-title">{detailTitles[activeDetail]}</h2>{report && <span>{report.canonicalName}</span>}</div><button className="modal-close" type="button" onClick={closeDetail} aria-label="ปิด">×</button></header><p className="ai-caution-inline">เนื้อหานี้สร้างโดย AI อาจมีข้อผิดพลาดหรือไม่ครบถ้วน กรุณาตรวจสอบก่อนเชื่อถือ</p><div className="detail-dialog-body">{detailLoading && <div className="detail-loading" aria-live="polite"><div className="loader-ring" /><strong>กำลังเตรียมข้อมูลเพิ่มเติม...</strong><p>อาจใช้เวลาประมาณ 30–90 วินาที กรุณารอสักครู่</p></div>}{detailError && <div className="detail-error" role="alert"><strong>ยังแสดงข้อมูลเพิ่มเติมไม่ได้</strong><p>{detailError}</p><button type="button" onClick={() => { setActiveDetail(null); setConfirmSection(activeDetail); }}>ลองอีกครั้ง</button></div>}{detailResult && <Markdown content={detailResult.markdown} className="detail-markdown" />}</div>{detailResult && <footer className="detail-dialog-footer"><span>ข้อมูลพร้อมอ่านแล้ว</span><small>ตรวจสอบแหล่งข้อมูลต้นฉบับก่อนนำไปใช้</small></footer>}</section></div>}

    <section className="support-section" aria-labelledby="support-title"><div className="support-copy"><span className="support-kicker">ช่วยให้เว็บไซต์นี้เปิดใช้ฟรีต่อไป</span><h2 id="support-title">ร่วมสนับสนุน DrugBrief</h2><p>เว็บไซต์นี้จัดทำขึ้นเพื่อช่วยให้ทุกคนเข้าถึงข้อมูลยาที่อ่านง่ายโดยไม่เสียค่าใช้จ่าย หากเว็บไซต์เป็นประโยชน์กับคุณ สามารถร่วมสนับสนุนค่าใช้บริการและการดูแลระบบได้ตามความสะดวก</p><small>การสนับสนุนไม่มีผลต่อข้อมูลหรือผลการค้นหา ขอบคุณที่ช่วยให้เราพัฒนาเว็บไซต์ต่อไป</small></div><div className="qr-card"><Image src="/QR_Tart.jpg" width={568} height={653} alt="คิวอาร์โค้ดพร้อมเพย์สำหรับสนับสนุน DrugBrief" unoptimized /><p>สแกนเพื่อสนับสนุนผ่านพร้อมเพย์</p></div></section>
    <section className="feedback-section"><div><span>อยากให้เราปรับปรุงอะไร?</span><h2>ส่งความคิดเห็นถึงผู้พัฒนา</h2><p>หากพบข้อมูลผิดพลาด ใช้งานติดขัด หรือมีข้อเสนอแนะ เรายินดีรับฟังทุกความคิดเห็น</p></div><a href="mailto:ratha.tart@gmail.com">ratha.tart@gmail.com <span>→</span></a></section>
    <footer className="app-footer"><div><strong>DrugBrief</strong><span>ข้อมูลยา ภาษาไทย สำหรับทุกคน</span></div><p>ไม่ติดตามผู้ใช้งาน · ไม่เก็บประวัติการค้นหาบนอุปกรณ์</p></footer>
  </div>;
}
