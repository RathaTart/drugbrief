# DrugBrief | Thai & English drug information

## Website preview

[Open DrugBrief](https://drugbrief.ratha-tart.workers.dev/)

![DrugBrief live homepage](docs/screenshots/drugbrief-live.png)

Actual live homepage, captured September 2026 at 1280 × 800 (16:10).


A web application that searches for drug information and presents AI-generated summaries with source references, supporting Thai and English queries.

**Stack:** TypeScript · React · Tailwind CSS · OpenRouter · Vinext/Vite

## Project at a glance

- A server-side `/api/drug` endpoint handles the AI provider integration, keeping the API key out of browser requests.
- The documented workflow validates input, filters reference URLs, and includes request timeouts and best-effort rate limiting.
- Reports link to their sources so readers can check the underlying information.

## Run locally

Use **Node.js 22.13 or newer**. Run `npm install`, copy `.env.example` to `.env.local`, set your `OPENROUTER_API_KEY`, then run `npm run dev`. Keep `.env.local` out of version control. The development and build scripts use Vinext; see [`package.json`](package.json).

**Scope:** an informational project, not a diagnostic or prescribing tool. Generated information needs independent verification. The original Thai guide and limitations follow.

---

# DrugBrief

เว็บค้นและสรุปข้อมูลยาสำหรับบุคลากรสุขภาพและบุคคลทั่วไป รองรับชื่อยาภาษาไทย/อังกฤษ ใช้ OpenRouter ค้นเว็บจากแหล่งข้อมูลที่เชื่อถือได้ และแสดงลิงก์อ้างอิงในรายงาน

## เริ่มใช้งานในเครื่อง

ต้องมี Node.js 22.13 ขึ้นไป

1. ติดตั้งแพ็กเกจด้วย `npm install`
2. คัดลอก `.env.example` เป็น `.env.local`
3. ใส่ `OPENROUTER_API_KEY` ของคุณใน `.env.local` — ห้าม commit ไฟล์นี้
4. เปิดด้วย `npm run dev`

## การทำงาน

- หน้าเว็บส่งเฉพาะชื่อยา ภาษา และประเภทผู้อ่านมายัง `/api/drug`
- API key อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น
- เซิร์ฟเวอร์ใช้ OpenRouter พร้อม web search โดยค่าปริยายคือ `minimax/minimax-m3:free`
- แหล่งอ้างอิงแสดงข้อความสนับสนุนจากผลการค้นหาเพื่อให้ตรวจสอบที่มาของข้อสรุปได้ โดยไม่เปิดเผย chain-of-thought ภายในของโมเดล
- ระบบรับอ้างอิงเฉพาะแหล่งทางการหรือสถาบันการแพทย์ที่กำหนด เช่น DailyMed, MedlinePlus, FDA, อย. ไทย, มหิดล, EMA, WHO, NHS, NIH, Mayo Clinic และหน่วยงานกำกับยาในประเทศต่าง ๆ
- คำตอบถูกตรวจรูปแบบและกรอง URL อ้างอิงก่อนส่งให้เบราว์เซอร์
- มี input validation, request timeout, best-effort rate limiting และคำเตือนด้านการแพทย์

## ข้อจำกัด

เครื่องมือนี้ให้ข้อมูลทั่วไป ไม่วินิจฉัย ไม่สั่งยา และไม่ให้ขนาดยาเฉพาะบุคคล ต้องตรวจสอบเอกสารกำกับยา คำสั่งยา และแนวทางของสถานพยาบาลก่อนนำไปใช้จริงทุกครั้ง การใช้ API และการค้นเว็บอาจมีข้อจำกัดหรือค่าใช้จ่ายตามบัญชีผู้ให้บริการ
