type Language = 'th' | 'en';
export type DetailSectionKey = 'generalInformation' | 'mechanism' | 'sideEffects' | 'precautions' | 'interactions' | 'nursingConsiderations';

type Source = {
  id: string;
  title: string;
  url: string;
  publisher: string;
  excerpt: string;
};

type Section = { summary: string; items: string[]; citationIds: string[] };

export type StaticDrugReport = {
  canonicalName: string;
  thaiName: string;
  alternateNames: string[];
  overview: string;
  quickFacts: { drugClass: string; forms: string[]; routes: string[]; useForViruses: string };
  generalInformation: Section;
  mechanism: Section;
  sideEffects: { common: string[]; serious: string[]; citationIds: string[] };
  precautions: Section;
  interactions: Section;
  nursingConsiderations: Section;
  limitations: string;
  sources: Source[];
};

const REVIEWED_AT = '2026-08-25T00:00:00.000Z';

function ceftriaxone(language: Language): StaticDrugReport {
  const th = language === 'th';
  const sources: Source[] = [
    {
      id: 'S1',
      title: 'DailyMed - Ceftriaxone Sodium official label',
      url: 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=19141ccd-e66c-49a2-a794-0616028495a7',
      publisher: 'dailymed.nlm.nih.gov',
      excerpt: th
        ? '### ฉลากยาทางการ\nDailyMed ระบุข้อบ่งใช้ กลไก การให้ทาง IV/IM คำเตือนเรื่อง ceftriaxone-calcium อาการแพ้รุนแรง ท้องเสียจาก *C. difficile* และภาวะเม็ดเลือดแดงแตก'
        : '### Official label\nDailyMed covers indications, IV/IM administration, mechanism, ceftriaxone-calcium warnings, severe hypersensitivity, *C. difficile* diarrhea, and hemolytic anemia.',
    },
    {
      id: 'S2',
      title: 'MedlinePlus - Ceftriaxone Injection',
      url: 'https://medlineplus.gov/druginfo/meds/a685032.html',
      publisher: 'medlineplus.gov',
      excerpt: th
        ? '### ข้อมูลผู้ป่วย\nMedlinePlus อธิบายว่า ceftriaxone ใช้รักษาการติดเชื้อแบคทีเรีย ไม่ใช้รักษาหวัด ไข้หวัดใหญ่ หรือการติดเชื้อไวรัส และระบุอาการที่ควรรีบติดต่อบุคลากรทางการแพทย์'
        : '### Patient information\nMedlinePlus explains that ceftriaxone treats bacterial infections, not colds, influenza, or other viral infections, and lists symptoms requiring urgent medical review.',
    },
    {
      id: 'S3',
      title: 'U.S. FDA - Rocephin prescribing information',
      url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/019632s067%2C019634s058%2C020002s037lbl.pdf',
      publisher: 'accessdata.fda.gov',
      excerpt: th
        ? '### ข้อมูลการสั่งใช้\nฉลาก FDA เน้นข้อห้ามในทารกแรกเกิดที่ต้องได้รับสารละลาย IV ที่มีแคลเซียม และข้อควรระวังด้านความเข้ากันได้ของสารละลาย'
        : '### Prescribing information\nThe FDA label emphasizes the neonatal contraindication with calcium-containing IV solutions and solution-compatibility precautions.',
    },
  ];

  return {
    canonicalName: 'Ceftriaxone',
    thaiName: 'เซฟไตรอะโซน',
    alternateNames: ['Ceftriaxone sodium', 'Rocephin'],
    overview: th
      ? 'Ceftriaxone เป็นยาปฏิชีวนะ cephalosporin รุ่นที่ 3 ชนิดฉีด ใช้รักษาการติดเชื้อแบคทีเรียที่ไวต่อยา ไม่ใช้รักษาการติดเชื้อไวรัส'
      : 'Ceftriaxone is an injectable third-generation cephalosporin antibiotic for susceptible bacterial infections; it does not treat viral infections.',
    quickFacts: {
      drugClass: th ? 'Cephalosporin รุ่นที่ 3 (beta-lactam)' : 'Third-generation cephalosporin (beta-lactam)',
      forms: th ? ['ผงยาหรือสารละลายสำหรับฉีด'] : ['Powder or solution for injection'],
      routes: ['IV', 'IM'],
      useForViruses: th ? 'ไม่ใช้ - ยานี้ออกฤทธิ์ต่อแบคทีเรีย' : 'No - it acts against bacteria',
    },
    generalInformation: {
      summary: th ? 'ใช้รักษาการติดเชื้อแบคทีเรียหลายตำแหน่งตามข้อบ่งใช้และผลความไวของเชื้อ' : 'Used for susceptible bacterial infections according to the approved indication and microbiology results.',
      items: th
        ? ['ตัวอย่างข้อบ่งใช้: การติดเชื้อทางเดินหายใจ ทางเดินปัสสาวะ ช่องท้อง กระแสเลือด กระดูก/ข้อ และเยื่อหุ้มสมอง', 'เลือกใช้ตามคำสั่งยา แนวทาง antimicrobial stewardship และข้อมูลความไวของเชื้อ']
        : ['Examples include respiratory, urinary, intra-abdominal, bloodstream, bone/joint, and meningeal infections.', 'Selection should follow the authorized order, antimicrobial-stewardship guidance, and susceptibility data.'],
      citationIds: ['S1', 'S2'],
    },
    mechanism: {
      summary: th ? 'จับ penicillin-binding proteins และยับยั้งการสร้างผนังเซลล์แบคทีเรีย ทำให้เชื้อตาย' : 'Binds penicillin-binding proteins and inhibits bacterial cell-wall synthesis, producing bactericidal activity.',
      items: [],
      citationIds: ['S1'],
    },
    sideEffects: {
      common: th ? ['ปวด กดเจ็บ หรือแข็งบริเวณฉีด', 'ท้องเสีย', 'ผื่นหรือคัน', 'คลื่นไส้หรืออาเจียน'] : ['Injection-site pain, tenderness, or induration', 'Diarrhea', 'Rash or itching', 'Nausea or vomiting'],
      serious: th ? ['Anaphylaxis หรืออาการแพ้รุนแรง', 'ท้องเสียรุนแรงหรือมีเลือดปนจาก C. difficile', 'ภาวะเม็ดเลือดแดงแตก', 'อาการทางระบบประสาท เช่น ชักหรือความรู้สึกตัวเปลี่ยน'] : ['Anaphylaxis or severe hypersensitivity', 'Severe or bloody diarrhea associated with C. difficile', 'Hemolytic anemia', 'Neurologic toxicity such as seizures or altered mental status'],
      citationIds: ['S1', 'S2'],
    },
    precautions: {
      summary: th ? 'ตรวจประวัติแพ้ beta-lactam และข้อจำกัดเรื่องสารละลายที่มีแคลเซียมก่อนให้ยา' : 'Check beta-lactam allergy history and calcium-solution restrictions before administration.',
      items: th
        ? ['ห้ามให้ทารกแรกเกิดอายุไม่เกิน 28 วันที่ต้องได้รับสารละลาย IV ที่มีแคลเซียม', 'ห้ามผสมหรือให้พร้อมกันในสาย IV เดียวกับสารละลายที่มีแคลเซียม', 'สารละลายที่ผสม lidocaine สำหรับ IM ห้ามให้ทาง IV', 'เฝ้าระวังท้องเสียรุนแรง เม็ดเลือดแดงแตก และตะกอนในถุงน้ำดีหรือทางเดินปัสสาวะ']
        : ['Contraindicated in neonates 28 days or younger who require calcium-containing IV solutions.', 'Do not mix or administer simultaneously in the same IV line with calcium-containing solutions.', 'A lidocaine-containing IM preparation must never be given intravenously.', 'Monitor for severe diarrhea, hemolysis, and biliary or urinary precipitates.'],
      citationIds: ['S1', 'S3'],
    },
    interactions: {
      summary: th ? 'ประเด็นสำคัญคือความเข้ากันได้กับสารละลาย IV และการทบทวนยาร่วมทั้งหมด' : 'Key concerns are IV-solution compatibility and a complete review of concomitant medicines.',
      items: th ? ['ตรวจสารละลายหรือยาที่มีแคลเซียมก่อนใช้สาย IV', 'ตรวจฉลากผลิตภัณฑ์และคู่มือความเข้ากันได้ของโรงพยาบาลทุกครั้ง'] : ['Check for calcium-containing solutions or medicines before IV use.', 'Consult the product label and local compatibility reference every time.'],
      citationIds: ['S1', 'S3'],
    },
    nursingConsiderations: {
      summary: th ? 'ยืนยันคำสั่งยา ประวัติแพ้ ผลเพาะเชื้อ ทางให้ยา และความเข้ากันได้ก่อนเตรียมยา' : 'Verify the order, allergy history, cultures, route, and compatibility before preparation.',
      items: th ? ['ประเมินอาการแพ้ระหว่างและหลังให้ยา', 'ติดตามอาการท้องเสียรุนแรงและผลตรวจเลือดตามแผน', 'ใช้วิธีผสม ความเข้มข้น และอัตราให้ยาตามฉลากและแนวทางสถานพยาบาล'] : ['Observe for hypersensitivity during and after administration.', 'Monitor for severe diarrhea and ordered laboratory parameters.', 'Use product-specific dilution, concentration, and administration guidance.'],
      citationIds: ['S1', 'S2', 'S3'],
    },
    limitations: th ? 'รายงานคงที่นี้ไม่ระบุขนาดยาเฉพาะบุคคล วิธีผสมของแต่ละผลิตภัณฑ์ หรือการปรับยาตามการทำงานของอวัยวะ' : 'This fixed report does not provide patient-specific dosing, product-specific preparation, or organ-function dose adjustment.',
    sources,
  };
}

function paracetamol(language: Language): StaticDrugReport {
  const th = language === 'th';
  const sources: Source[] = [
    {
      id: 'S1',
      title: 'MedlinePlus - Acetaminophen',
      url: 'https://medlineplus.gov/druginfo/meds/a681004.html',
      publisher: 'medlineplus.gov',
      excerpt: th
        ? '### ข้อมูลผู้ป่วย\nMedlinePlus ระบุว่า acetaminophen ใช้บรรเทาปวดเล็กน้อยถึงปานกลางและลดไข้ พร้อมเตือนให้ตรวจส่วนประกอบของยาทุกผลิตภัณฑ์เพื่อหลีกเลี่ยงการได้รับซ้ำซ้อน'
        : '### Patient information\nMedlinePlus describes acetaminophen for mild-to-moderate pain and fever and warns users to check all product ingredients to avoid duplication.',
    },
    {
      id: 'S2',
      title: 'DailyMed - Acetaminophen tablet label',
      url: 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=1098d0e7-8202-4018-a2d2-b0c80ee58b56',
      publisher: 'dailymed.nlm.nih.gov',
      excerpt: th
        ? '### ฉลากยา\nฉลาก DailyMed ระบุข้อบ่งใช้ลดไข้และบรรเทาปวด รวมถึงคำเตือนเรื่องตับ การใช้ร่วมกับผลิตภัณฑ์ที่มี acetaminophen และอาการแพ้หรือผิวหนังรุนแรง'
        : '### Product label\nThe DailyMed label covers fever and pain indications and warnings about liver injury, duplicate acetaminophen products, allergy, and severe skin reactions.',
    },
    {
      id: 'S3',
      title: 'U.S. FDA - Acetaminophen safety information',
      url: 'https://www.fda.gov/consumers/consumer-updates/dont-overuse-acetaminophen',
      publisher: 'fda.gov',
      excerpt: th
        ? '### ความปลอดภัย\nFDA เตือนว่า acetaminophen อยู่ในยาหลายชนิด การใช้เกินคำแนะนำหรือใช้หลายผลิตภัณฑ์ร่วมกันอาจทำให้ตับเสียหายรุนแรงได้'
        : '### Safety information\nThe FDA warns that acetaminophen is present in many products and that excessive or duplicate use can cause severe liver injury.',
    },
  ];

  return {
    canonicalName: th ? 'Paracetamol' : 'Paracetamol (Acetaminophen)',
    thaiName: 'พาราเซตามอล',
    alternateNames: ['Acetaminophen', 'APAP', 'PCM'],
    overview: th ? 'Paracetamol หรือ acetaminophen เป็นยาแก้ปวดและลดไข้ ไม่ใช่ยาต้านไวรัส และไม่รักษาสาเหตุของการติดเชื้อ' : 'Paracetamol, also called acetaminophen, is an analgesic and antipyretic. It is not antiviral and does not treat the cause of an infection.',
    quickFacts: {
      drugClass: th ? 'ยาแก้ปวดที่ไม่ใช่ opioid และยาลดไข้' : 'Non-opioid analgesic and antipyretic',
      forms: th ? ['ยาเม็ด/แคปซูล', 'ยาน้ำ', 'ยาเหน็บ', 'ยาฉีด - ขึ้นกับผลิตภัณฑ์'] : ['Tablets/capsules', 'Oral liquid', 'Suppositories', 'Injection - product dependent'],
      routes: th ? ['รับประทาน', 'ทางทวารหนัก', 'IV - บางผลิตภัณฑ์'] : ['Oral', 'Rectal', 'IV - selected products'],
      useForViruses: th ? 'ไม่รักษาไวรัส แต่ช่วยลดไข้หรือปวด' : 'Does not treat viruses; may relieve fever or pain',
    },
    generalInformation: {
      summary: th ? 'ใช้บรรเทาปวดเล็กน้อยถึงปานกลางและลดไข้ โดยต้องคำนวณปริมาณรวมจากทุกผลิตภัณฑ์' : 'Used for mild-to-moderate pain and fever; the total amount from every product must be considered.',
      items: th ? ['พบได้ทั้งผลิตภัณฑ์เดี่ยวและยาสูตรผสม', 'ชื่อ acetaminophen, paracetamol และตัวย่อ APAP อาจหมายถึงตัวยาเดียวกัน'] : ['Available alone and in many combination products.', 'Acetaminophen, paracetamol, and the abbreviation APAP may refer to the same active ingredient.'],
      citationIds: ['S1', 'S2', 'S3'],
    },
    mechanism: {
      summary: th ? 'ออกฤทธิ์หลักในระบบประสาทส่วนกลางเพื่อลดการรับรู้ความปวดและช่วยปรับศูนย์ควบคุมอุณหภูมิ กลไกที่สมบูรณ์ยังไม่ทราบแน่ชัด' : 'Acts mainly in the central nervous system to reduce pain perception and fever; the complete mechanism is not fully established.',
      items: [],
      citationIds: ['S1', 'S2'],
    },
    sideEffects: {
      common: th ? ['โดยทั่วไปทนยาได้ดีเมื่อใช้ตามฉลาก', 'คลื่นไส้หรือไม่สบายท้องอาจเกิดได้', 'ผื่นหรือคัน'] : ['Generally well tolerated when used as directed', 'Nausea or stomach discomfort may occur', 'Rash or itching'],
      serious: th ? ['ตับเสียหาย โดยเฉพาะเมื่อได้รับเกินหรือซ้ำซ้อน', 'อาการแพ้รุนแรง', 'ผื่นพุพองหรือผิวหนังลอก', 'อาการจากการได้รับยาเกินอาจเริ่มไม่ชัดเจนและต้องประเมินเร่งด่วน'] : ['Liver injury, especially after excessive or duplicate exposure', 'Severe allergic reaction', 'Blistering or peeling skin reactions', 'Overdose may initially be subtle and requires urgent assessment'],
      citationIds: ['S1', 'S2', 'S3'],
    },
    precautions: {
      summary: th ? 'ตรวจชื่อส่วนประกอบและปริมาณรวมจากยาทุกชนิดก่อนใช้' : 'Check active ingredients and the combined total from every medicine before use.',
      items: th ? ['หลีกเลี่ยงการใช้ผลิตภัณฑ์ที่มี paracetamol/acetaminophen ซ้ำกัน', 'ผู้มีโรคตับ ดื่มแอลกอฮอล์เป็นประจำ หรือได้รับยาเกินควรขอคำแนะนำจากบุคลากรทางการแพทย์', 'หากสงสัยได้รับยาเกิน ให้ขอความช่วยเหลือทันทีแม้ยังไม่มีอาการ'] : ['Avoid using more than one paracetamol/acetaminophen-containing product at the same time.', 'People with liver disease, regular alcohol use, or possible excessive exposure need professional advice.', 'Seek urgent help for suspected overdose even when symptoms are absent.'],
      citationIds: ['S1', 'S2', 'S3'],
    },
    interactions: {
      summary: th ? 'ต้องทบทวนยาสูตรผสม แอลกอฮอล์ ยาต้านการแข็งตัวของเลือด และยาที่มีผลต่อตับ' : 'Review combination products, alcohol, anticoagulants, and medicines affecting the liver.',
      items: th ? ['การใช้ต่อเนื่องร่วมกับ warfarin อาจต้องติดตาม INR ตามแผน', 'อย่านับเฉพาะชื่อการค้า ให้ตรวจคำว่า paracetamol, acetaminophen หรือ APAP บนฉลาก'] : ['Repeated use with warfarin may require INR monitoring according to the care plan.', 'Check labels for paracetamol, acetaminophen, or APAP rather than relying on brand names.'],
      citationIds: ['S1', 'S3'],
    },
    nursingConsiderations: {
      summary: th ? 'คำนวณปริมาณรวมทุกแหล่ง ประเมินความเสี่ยงต่อตับ และยืนยันข้อบ่งใช้ก่อนให้ยา' : 'Calculate exposure from all sources, assess liver risk, and confirm the indication before administration.',
      items: th ? ['ตรวจ PRN และยาสูตรผสมเพื่อป้องกันการให้ซ้ำ', 'ติดตามอาการปวด ไข้ และสัญญาณตับผิดปกติตามบริบท', 'หากสงสัยยาเกิน ให้ดำเนินการตามแนวทางพิษวิทยาของสถานพยาบาลทันที'] : ['Check PRN and combination medicines to prevent duplicate administration.', 'Monitor pain, temperature, and signs of liver injury as clinically appropriate.', 'Follow the local toxicology pathway immediately for suspected overdose.'],
      citationIds: ['S1', 'S2', 'S3'],
    },
    limitations: th ? 'รายงานนี้ไม่ให้ขนาดยารายบุคคล เพราะขนาดสูงสุดและช่วงห่างขึ้นกับอายุ น้ำหนัก การทำงานของตับ ผลิตภัณฑ์ และคำสั่งยา' : 'This report omits individual dosing because limits and intervals depend on age, weight, liver function, formulation, and the authorized order.',
    sources,
  };
}

function amoxicillin(language: Language): StaticDrugReport {
  const th = language === 'th';
  const sources: Source[] = [
    {
      id: 'S1',
      title: 'MedlinePlus - Amoxicillin',
      url: 'https://medlineplus.gov/druginfo/meds/a685001.html',
      publisher: 'medlineplus.gov',
      excerpt: th
        ? '### ข้อมูลผู้ป่วย\nMedlinePlus ระบุว่า amoxicillin ใช้รักษาการติดเชื้อแบคทีเรียบางชนิด ไม่ใช้รักษาหวัด ไข้หวัดใหญ่ หรือไวรัส และแนะนำให้ใช้ยาตามคำสั่งให้ครบตามแผน'
        : '### Patient information\nMedlinePlus states that amoxicillin treats selected bacterial infections, not colds, influenza, or viral infections, and should be taken exactly as prescribed.',
    },
    {
      id: 'S2',
      title: 'DailyMed - Amoxicillin capsule label',
      url: 'https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=3a4afd36-dffa-44a1-9d09-e93cf66053bf',
      publisher: 'dailymed.nlm.nih.gov',
      excerpt: th
        ? '### ฉลากยา\nฉลาก DailyMed ระบุกลไกยับยั้งการสร้างผนังเซลล์แบคทีเรีย ข้อบ่งใช้ คำเตือนเรื่อง anaphylaxis ผื่นรุนแรง และท้องเสียจาก *C. difficile*'
        : '### Official label\nThe DailyMed label covers inhibition of bacterial cell-wall synthesis, indications, anaphylaxis, severe skin reactions, and *C. difficile*-associated diarrhea.',
    },
    {
      id: 'S3',
      title: 'Thai FDA National Drug Information - Amoxicillin search',
      url: 'https://ndi.fda.moph.go.th/drug_info/index?name=amoxicillin&per_page=12',
      publisher: 'ndi.fda.moph.go.th',
      excerpt: th
        ? '### ฐานข้อมูลผลิตภัณฑ์\nฐานข้อมูลยาแห่งชาติใช้ตรวจสอบผลิตภัณฑ์ amoxicillin ที่ขึ้นทะเบียนในประเทศไทย ชื่อการค้า รูปแบบ และผู้รับอนุญาต'
        : '### Registered products\nThailand\'s National Drug Information database can be used to verify registered amoxicillin products, trade names, dosage forms, and license holders.',
    },
  ];

  return {
    canonicalName: 'Amoxicillin',
    thaiName: 'อะม็อกซีซิลลิน',
    alternateNames: ['Amoxicillin trihydrate'],
    overview: th ? 'Amoxicillin เป็นยาปฏิชีวนะกลุ่ม aminopenicillin ใช้รักษาการติดเชื้อแบคทีเรียที่ไวต่อยา ไม่ใช้รักษาหวัด ไข้หวัดใหญ่ หรือการติดเชื้อไวรัส' : 'Amoxicillin is an aminopenicillin antibiotic for susceptible bacterial infections; it does not treat colds, influenza, or other viral infections.',
    quickFacts: {
      drugClass: th ? 'Aminopenicillin (beta-lactam)' : 'Aminopenicillin (beta-lactam)',
      forms: th ? ['แคปซูล', 'ยาเม็ด', 'ผงสำหรับยาน้ำแขวนตะกอน'] : ['Capsules', 'Tablets', 'Powder for oral suspension'],
      routes: th ? ['รับประทาน'] : ['Oral'],
      useForViruses: th ? 'ไม่ใช้ - ยานี้ออกฤทธิ์ต่อแบคทีเรีย' : 'No - it acts against bacteria',
    },
    generalInformation: {
      summary: th ? 'ใช้รักษาการติดเชื้อแบคทีเรียบางชนิดตามข้อบ่งใช้และผลความไวของเชื้อ' : 'Used for selected susceptible bacterial infections according to approved indications and microbiology results.',
      items: th ? ['ตัวอย่างข้อบ่งใช้: การติดเชื้อหู คอ จมูก ทางเดินหายใจ ทางเดินปัสสาวะ และผิวหนังบางชนิด', 'อาจใช้ร่วมกับยาอื่นในบางสูตรการรักษา เช่น H. pylori ตามคำสั่งผู้รักษา'] : ['Examples include selected ear, nose, throat, respiratory, urinary, and skin infections.', 'May be combined with other medicines in selected regimens such as H. pylori treatment.'],
      citationIds: ['S1', 'S2'],
    },
    mechanism: {
      summary: th ? 'จับ penicillin-binding proteins และยับยั้งการสร้างผนังเซลล์แบคทีเรีย ทำให้เชื้อแตกและตาย' : 'Binds penicillin-binding proteins and inhibits bacterial cell-wall synthesis, leading to bacterial death.',
      items: [],
      citationIds: ['S2'],
    },
    sideEffects: {
      common: th ? ['คลื่นไส้', 'อาเจียน', 'ท้องเสีย', 'ผื่น'] : ['Nausea', 'Vomiting', 'Diarrhea', 'Rash'],
      serious: th ? ['Anaphylaxis หรืออาการแพ้รุนแรง', 'ผื่นพุพองหรือผิวหนังลอก', 'ท้องเสียรุนแรงหรือมีเลือดปนจาก C. difficile', 'ตัวเหลือง ตาเหลือง หรือสัญญาณตับผิดปกติ'] : ['Anaphylaxis or severe hypersensitivity', 'Blistering or peeling skin reactions', 'Severe or bloody diarrhea associated with C. difficile', 'Jaundice or other signs of liver injury'],
      citationIds: ['S1', 'S2'],
    },
    precautions: {
      summary: th ? 'ตรวจประวัติแพ้ penicillin, cephalosporin และ beta-lactam อื่นก่อนใช้' : 'Check for penicillin, cephalosporin, and other beta-lactam allergies before use.',
      items: th ? ['หลีกเลี่ยงในผู้มีประวัติแพ้ amoxicillin หรือ penicillin รุนแรง', 'ประเมินการทำงานของไตตามบริบท เพราะบางรายต้องปรับแผนการใช้ยา', 'ผู้ป่วย infectious mononucleosis มีโอกาสเกิดผื่นจาก amoxicillin สูงขึ้น', 'เฝ้าระวังท้องเสียรุนแรงระหว่างใช้หรือหลังหยุดยา'] : ['Avoid in patients with a serious previous reaction to amoxicillin or penicillins.', 'Assess renal function when clinically relevant because the regimen may need adjustment.', 'Amoxicillin-associated rash is more frequent in infectious mononucleosis.', 'Monitor for severe diarrhea during therapy or after it ends.'],
      citationIds: ['S1', 'S2'],
    },
    interactions: {
      summary: th ? 'ทบทวนยาร่วมทั้งหมด โดยเฉพาะยาต้านการแข็งตัวของเลือด allopurinol และ probenecid' : 'Review all concomitant medicines, especially anticoagulants, allopurinol, and probenecid.',
      items: th ? ['probenecid อาจเพิ่มและยืดระดับ amoxicillin ในเลือด', 'allopurinol อาจเพิ่มโอกาสเกิดผื่น', 'ผู้ใช้ยาต้านการแข็งตัวของเลือดอาจต้องติดตามตามแผนการรักษา'] : ['Probenecid can increase and prolong amoxicillin blood concentrations.', 'Allopurinol may increase the likelihood of rash.', 'Patients taking anticoagulants may require monitoring according to the care plan.'],
      citationIds: ['S2'],
    },
    nursingConsiderations: {
      summary: th ? 'ยืนยันข้อบ่งใช้ ประวัติแพ้ ผลเพาะเชื้อ รูปแบบยา และคำสั่งก่อนให้ยา' : 'Verify the indication, allergy history, cultures, formulation, and authorized order before administration.',
      items: th ? ['ติดตามอาการแพ้ ผื่น และท้องเสียรุนแรง', 'เขย่ายาน้ำแขวนตะกอนตามฉลากและใช้เครื่องมือวัดที่เหมาะสม', 'ส่งเสริมให้ใช้ยาตามคำสั่งครบตามแผนและไม่เก็บยาที่เหลือไว้ใช้เอง'] : ['Monitor for hypersensitivity, rash, and severe diarrhea.', 'Shake oral suspension as directed and use an appropriate measuring device.', 'Support adherence to the prescribed course and discourage self-use of leftovers.'],
      citationIds: ['S1', 'S2'],
    },
    limitations: th ? 'รายงานนี้ไม่ให้ขนาดยารายบุคคล การปรับตามไต หรือคำแนะนำสูตรยาสำหรับโรคเฉพาะ ต้องตรวจฉลากและคำสั่งยา' : 'This report omits individual dosing, renal adjustment, and disease-specific regimens; consult the product label and authorized order.',
    sources,
  };
}

const aliases = new Map<string, 'ceftriaxone' | 'paracetamol' | 'amoxicillin'>([
  ['ceftriaxone', 'ceftriaxone'],
  ['เซฟไตรอะโซน', 'ceftriaxone'],
  ['paracetamol', 'paracetamol'],
  ['acetaminophen', 'paracetamol'],
  ['พาราเซตามอล', 'paracetamol'],
  ['amoxicillin', 'amoxicillin'],
  ['อะม็อกซีซิลลิน', 'amoxicillin'],
  ['อะม็อกซิซิลลิน', 'amoxicillin'],
]);

export function getStaticDrugReport(query: string, language: Language) {
  const key = aliases.get(query.trim().toLowerCase().replace(/[\s_-]+/g, ''));
  if (!key) return null;
  const report = key === 'ceftriaxone'
    ? ceftriaxone(language)
    : key === 'paracetamol'
      ? paracetamol(language)
      : amoxicillin(language);
  return { report, reviewedAt: REVIEWED_AT };
}

export function getStaticDrugDetail(query: string, language: Language, sectionKey: DetailSectionKey) {
  const result = getStaticDrugReport(query, language);
  if (!result) return null;
  const { report } = result;
  const th = language === 'th';
  const titles: Record<DetailSectionKey, string> = th ? {
    generalInformation: 'ข้อมูลทั่วไปของยา',
    mechanism: 'กลไกการออกฤทธิ์',
    sideEffects: 'ผลข้างเคียงและสัญญาณอันตราย',
    precautions: 'ข้อควรระวังสำคัญ',
    interactions: 'ปฏิกิริยาระหว่างยาและสิ่งที่ต้องตรวจสอบ',
    nursingConsiderations: 'ข้อพิจารณาสำหรับบุคลากรสุขภาพ',
  } : {
    generalInformation: 'General drug information',
    mechanism: 'Mechanism of action',
    sideEffects: 'Adverse effects and urgent warning signs',
    precautions: 'Important precautions',
    interactions: 'Interactions and checks',
    nursingConsiderations: 'Healthcare practice considerations',
  };

  let summary = '';
  let items: string[] = [];
  let citationIds: string[] = [];
  if (sectionKey === 'sideEffects') {
    summary = th
      ? 'แยกอาการที่ควรเฝ้าดูออกจากอาการรุนแรงที่ต้องประเมินหรือขอความช่วยเหลือทันที'
      : 'Distinguish effects to monitor from serious symptoms requiring urgent assessment.';
    items = [
      ...(th ? ['**พบบ่อย / ควรเฝ้าดู**'] : ['**Common / monitor**']),
      ...report.sideEffects.common,
      ...(th ? ['**อาการอันตราย**'] : ['**Serious warning signs**']),
      ...report.sideEffects.serious,
    ];
    citationIds = report.sideEffects.citationIds;
  } else {
    const section = report[sectionKey];
    summary = section.summary;
    items = section.items;
    citationIds = section.citationIds;
  }

  const evidence = report.sources
    .filter((source) => citationIds.includes(source.id))
    .map((source) => `### [${source.id} - ${source.title}](${source.url})\n${source.excerpt}`)
    .join('\n\n');
  const points = items.length ? items.map((item) => `- ${item}`).join('\n') : (th ? '- ไม่มีหัวข้อย่อยเพิ่มเติมจากหลักฐานที่คัดไว้' : '- No additional subpoints are available in the curated evidence.');
  const safety = th
    ? 'ข้อมูลนี้เป็นรายงานคงที่เพื่อช่วยค้นข้อมูล ไม่ใช้แทนคำสั่งยา ฉลากผลิตภัณฑ์ แนวทางสถานพยาบาล หรือการประเมินของผู้เชี่ยวชาญ'
    : 'This fixed report supports information retrieval and does not replace an authorized order, product label, local protocol, or professional assessment.';

  return `# ${titles[sectionKey]}\n\n> ${summary}\n\n## ${th ? 'ประเด็นสำคัญ' : 'Key points'}\n\n${points}\n\n## ${th ? 'หลักฐานที่ใช้' : 'Evidence used'}\n\n${evidence}\n\n## ${th ? 'ขอบเขตความปลอดภัย' : 'Safety boundary'}\n\n${safety}`;
}
