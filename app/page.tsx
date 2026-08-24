const source = {
  dailymed: 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=19141ccd-e66c-49a2-a794-0616028495a7',
  medline: 'https://medlineplus.gov/druginfo/meds/a685032.html',
  thaiFda: 'https://ndi.fda.moph.go.th/drug_info/index?name=ceftriaxone&per_page=12',
  mahidol: 'https://pharmacy.mahidol.ac.th/dic/qa_full.php?id=10520',
  fda: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/019632s067%2C019634s058%2C020002s037lbl.pdf',
};

function Ref({ n, href, label }: { n: number; href: string; label?: string }) {
  return <a className="ref" href={href} target="_blank" rel="noreferrer" aria-label={label ?? `เปิดแหล่งอ้างอิง ${n}`}>{n}</a>;
}

const sections = [
  ['common', 'ข้อมูลทั่วไป'],
  ['mechanism', 'กลไกการออกฤทธิ์'],
  ['effects', 'ผลข้างเคียง'],
  ['cautions', 'ข้อควรระวัง'],
];

export default function Home() {
  return <>
    <header className="site-header">
      <a className="logo" href="#top"><span className="logo-mark">+</span><span><b>DrugBrief</b><small>รายงานยาสำหรับพยาบาล</small></span></a>
      <div className="header-meta"><span>ข้อมูลจากแหล่งทางการ</span><a href="#sources">ดูแหล่งอ้างอิง</a></div>
    </header>

    <main id="top">
      <section className="hero">
        <div className="hero-main">
          <div className="eyebrow">รายงานยา • 4 คำถาม</div>
          <span className="rx">ใช้ตามคำสั่งแพทย์</span>
          <h1>Ceftriaxone</h1>
          <p className="thai">เซฟไตรอะโซน <span>ceftriaxone sodium</span></p>
          <p className="intro">สรุปสั้นสำหรับอ่านประกอบ drug chart ก่อนเตรียมและให้ยา ไม่แทนฉลากผลิตภัณฑ์ แนวทางของโรงพยาบาล หรือคำสั่งแพทย์ <Ref n={1} href={source.dailymed} /></p>
        </div>
        <aside className="quick-card" aria-label="ข้อมูลย่อ">
          <div><span>กลุ่มยา</span><strong>Cephalosporin รุ่นที่ 3 <Ref n={1} href={source.dailymed} /></strong></div>
          <div><span>รูปแบบ</span><strong>ยาฉีด IV / IM <Ref n={1} href={source.dailymed} /></strong></div>
          <div><span>ฤทธิ์ต่อเชื้อ</span><strong>ฆ่าเชื้อแบคทีเรีย <Ref n={4} href={source.mahidol} /></strong></div>
          <div><span>ใช้รักษาไวรัส?</span><strong className="no">ไม่ใช้ <Ref n={2} href={source.medline} /></strong></div>
        </aside>
      </section>

      <nav className="question-nav" aria-label="คำถามในรายงาน">
        {sections.map(([id, title], i) => <a href={`#${id}`} key={id}><span>{i + 1}</span>{title}</a>)}
      </nav>

      <div className="report">
        <section className="question" id="common">
          <div className="question-head"><span>01</span><div><small>คำถามที่ 1</small><h2>ข้อมูลทั่วไปของยานี้คืออะไร?</h2></div></div>
          <div className="common-grid">
            <div><small>ชื่อสามัญ</small><strong>Ceftriaxone</strong><p>มักอยู่ในรูป ceftriaxone sodium <Ref n={1} href={source.dailymed} /></p></div>
            <div><small>กลุ่มยา</small><strong>ยาปฏิชีวนะ cephalosporin รุ่นที่ 3</strong><p>เป็นยากลุ่ม beta-lactam <Ref n={1} href={source.dailymed} /></p></div>
            <div><small>รูปแบบ / ทางให้ยา</small><strong>ผงยาฉีดหรือสารละลายสำหรับฉีด</strong><p>ให้ทางหลอดเลือดดำ (IV) หรือกล้ามเนื้อ (IM) ตามผลิตภัณฑ์และคำสั่ง <Ref n={1} href={source.dailymed} /></p></div>
            <div><small>ใช้รักษา</small><strong>การติดเชื้อแบคทีเรียบางชนิด</strong><p>เช่น การติดเชื้อทางเดินหายใจ ทางเดินปัสสาวะ กระแสเลือด ช่องท้อง กระดูก/ข้อ และเยื่อหุ้มสมอง ตามข้อบ่งใช้ <Ref n={1} href={source.dailymed} /></p></div>
          </div>
          <div className="brand-line"><b>ตัวอย่างชื่อการค้าในฐานข้อมูล อย. ไทย</b><span>ROCEPHIN, REX-3, MONOTAX 1 GM. INJECTION</span><Ref n={3} href={source.thaiFda} /></div>
        </section>

        <section className="question" id="mechanism">
          <div className="question-head"><span>02</span><div><small>คำถามที่ 2</small><h2>กลไกการออกฤทธิ์เป็นอย่างไร?</h2></div></div>
          <div className="plain-answer"><span className="answer-label">แบบเข้าใจง่าย</span><p><strong>Ceftriaxone ทำให้แบคทีเรียสร้าง “ผนังเซลล์” ไม่สำเร็จ</strong> เมื่อผนังเซลล์ไม่แข็งแรง แบคทีเรียจึงแตกและตาย ยานี้จึงเป็นยาฆ่าเชื้อแบคทีเรีย ไม่ได้ฆ่าไวรัส <Ref n={1} href={source.dailymed} /><Ref n={4} href={source.mahidol} /></p></div>
          <div className="flow" aria-label="ลำดับกลไกการออกฤทธิ์"><div><span>1</span><p>ยาไปจับตำแหน่งสร้างผนังเซลล์</p></div><b>→</b><div><span>2</span><p>แบคทีเรียสร้างผนังเซลล์ต่อไม่ได้</p></div><b>→</b><div><span>3</span><p>เซลล์แบคทีเรียแตกและตาย</p></div></div>
          <div className="memory"><b>จำสั้น ๆ:</b> หยุดสร้างผนังเซลล์ → ฆ่าเชื้อแบคทีเรีย <Ref n={1} href={source.dailymed} /></div>
        </section>

        <section className="question" id="effects">
          <div className="question-head"><span>03</span><div><small>คำถามที่ 3</small><h2>ผลข้างเคียงที่ควรสังเกตมีอะไรบ้าง?</h2></div></div>
          <div className="effect-columns">
            <div className="effect-card common"><div className="card-title"><span>พบบ่อย / ควรเฝ้าดู</span><small>รายงานหากมากหรือไม่ดีขึ้น</small></div><ul>
              <li>ปวด กดเจ็บ แข็ง หรืออุ่นบริเวณฉีด <Ref n={2} href={source.medline} /></li>
              <li>ท้องเสีย <Ref n={1} href={source.dailymed} /></li>
              <li>ผื่น คัน ไข้ หรือหนาวสั่น <Ref n={1} href={source.dailymed} /></li>
              <li>คลื่นไส้หรืออาเจียน <Ref n={1} href={source.dailymed} /></li>
            </ul></div>
            <div className="effect-card urgent"><div className="card-title"><span>อาการอันตราย</span><small>หยุดและขอความช่วยเหลือตามแนวทางทันที</small></div><ul>
              <li>หายใจลำบาก หน้า คอ หรือลิ้นบวม ผื่นพุพอง <Ref n={2} href={source.medline} /></li>
              <li>ถ่ายเหลวมาก มีเลือดปน ปวดเกร็ง หรือมีไข้ <Ref n={1} href={source.dailymed} /></li>
              <li>ซีด อ่อนแรง หอบ หรือปัสสาวะสีเข้ม—อาจเกี่ยวกับเม็ดเลือดแดงแตก <Ref n={1} href={source.dailymed} /></li>
              <li>ชักหรือความรู้สึกตัวเปลี่ยนแปลง <Ref n={2} href={source.medline} /></li>
            </ul></div>
          </div>
          <p className="subnote">รายการนี้ไม่ครอบคลุมอาการไม่พึงประสงค์ทั้งหมด และความถี่อาจแตกต่างตามผู้ป่วยและผลิตภัณฑ์ <Ref n={1} href={source.dailymed} /></p>
        </section>

        <section className="question" id="cautions">
          <div className="question-head"><span>04</span><div><small>คำถามที่ 4</small><h2>ข้อควรระวังก่อนเตรียมและให้ยาคืออะไร?</h2></div></div>
          <div className="nurse-note"><span>สำหรับการทำงาน</span><p>ตรวจคำสั่งยา ฉลากผลิตภัณฑ์ ความแรง ตัวทำละลาย ทางให้ยา และแนวทางของโรงพยาบาลทุกครั้ง เพราะวิธีผสมและความคงตัวอาจต่างกันตามผลิตภัณฑ์</p></div>
          <ol className="checklist">
            <li><span>1</span><div><b>ถามและตรวจประวัติแพ้ยา</b><p>โดยเฉพาะ ceftriaxone, cephalosporin, penicillin หรือ beta-lactam อื่น และเฝ้าระวัง anaphylaxis ระหว่าง/หลังให้ยา <Ref n={1} href={source.dailymed} /></p></div></li>
            <li><span>2</span><div><b>ระวังสารละลายที่มีแคลเซียม</b><p>ห้ามผสมหรือให้พร้อมกันในสาย IV เดียวกับสารละลายที่มีแคลเซียม เช่น Ringer’s/Hartmann’s; ในทารกอายุ ≤28 วันที่ต้องได้รับ IV calcium มีข้อห้ามแม้ใช้คนละสาย <Ref n={1} href={source.dailymed} /><Ref n={5} href={source.fda} /></p></div></li>
            <li><span>3</span><div><b>ถ้าใช้ lidocaine เป็นตัวทำละลายสำหรับ IM</b><p>สารละลายนั้นห้ามให้ทาง IV และต้องตรวจข้อห้ามของ lidocaine ก่อนใช้ <Ref n={1} href={source.dailymed} /></p></div></li>
            <li><span>4</span><div><b>เฝ้าระวังท้องเสียรุนแรง</b><p>C. difficile-associated diarrhea อาจเกิดระหว่างใช้ยาหรือหลังหยุดยา หากถ่ายเหลวมาก มีเลือดปน ปวดท้อง หรือมีไข้ ต้องรายงาน <Ref n={1} href={source.dailymed} /></p></div></li>
            <li><span>5</span><div><b>เฝ้าระวังภาวะเม็ดเลือดแดงแตกและตะกอนในถุงน้ำดี/ทางเดินปัสสาวะ</b><p>รายงานอาการซีดเฉียบพลัน ปวดท้อง ปัสสาวะผิดปกติ หรือผลตรวจที่น่าสงสัย <Ref n={1} href={source.dailymed} /></p></div></li>
          </ol>
        </section>

        <aside className="disclaimer"><b>ขอบเขตของรายงานนี้</b><p>ใช้เพื่อสรุปข้อมูลและช่วยค้นแหล่งอ้างอิง ไม่ใช้แทน drug order, เอกสารกำกับยา, คู่มือการผสมยา, นโยบายโรงพยาบาล หรือการประเมินของแพทย์และเภสัชกร</p></aside>

        <section className="sources" id="sources"><div className="sources-head"><small>REFERENCES</small><h2>แหล่งอ้างอิงที่กดดูได้</h2><p>หมายเลขในวงกลมข้างทุกคำตอบเชื่อมมายังรายการนี้</p></div><ol>
          <li><span>1</span><div><b>DailyMed — Ceftriaxone Sodium Official Label</b><small>กลไก ข้อบ่งใช้ วิธีให้ยา ข้อห้าม คำเตือน และอาการไม่พึงประสงค์ • ปรับปรุง 19 ม.ค. 2026</small></div><a href={source.dailymed} target="_blank" rel="noreferrer">เปิดแหล่งข้อมูล ↗</a></li>
          <li><span>2</span><div><b>MedlinePlus — Ceftriaxone Injection</b><small>ข้อมูลสำหรับผู้ป่วยและอาการที่ต้องรีบติดต่อบุคลากรทางการแพทย์</small></div><a href={source.medline} target="_blank" rel="noreferrer">เปิดแหล่งข้อมูล ↗</a></li>
          <li><span>3</span><div><b>ฐานข้อมูลยาแห่งชาติ — ค้นหา ceftriaxone</b><small>สำนักงานคณะกรรมการอาหารและยา กระทรวงสาธารณสุข</small></div><a href={source.thaiFda} target="_blank" rel="noreferrer">เปิดฐานข้อมูล อย. ↗</a></li>
          <li><span>4</span><div><b>หน่วยคลังข้อมูลยา คณะเภสัชศาสตร์ มหาวิทยาลัยมหิดล</b><small>คำตอบเรื่องข้อมูลและผลข้างเคียงของ Ceftriaxone • 21 พ.ค. 2025</small></div><a href={source.mahidol} target="_blank" rel="noreferrer">เปิดบทความ ↗</a></li>
          <li><span>5</span><div><b>U.S. FDA Prescribing Information</b><small>คำเตือน ceftriaxone-calcium ในทารกแรกเกิด • 2025</small></div><a href={source.fda} target="_blank" rel="noreferrer">เปิด PDF ↗</a></li>
        </ol></section>
      </div>
    </main>

    <footer><div><b>DrugBrief</b><span>รายงานยาแบบ 4 คำถาม</span></div><p>Proof of Concept • ตรวจสอบแหล่งข้อมูล 24 ส.ค. 2569</p></footer>
  </>;
}
