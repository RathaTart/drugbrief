# DrugBrief

Drug information made easier to explore. Search using Thai or English drug names and read AI-generated summaries with references you can open and check.

## [Open the live website →](https://drugbrief.ratha-tart.workers.dev/)

**React · TypeScript · Tailwind CSS · Vinext/Vite · OpenRouter · Cloudflare Workers**

## Website preview

[![DrugBrief live homepage](docs/screenshots/drugbrief-live.png)](https://drugbrief.ratha-tart.workers.dev/)

*Actual live homepage, captured September 2026.*

## Features

- Thai and English drug-name queries.
- Readable summaries with linked references.
- Server-side AI integration that keeps provider keys out of browser requests.
- Input validation, reference filtering, request timeouts, and best-effort rate limiting.

## How it works

```text
Drug query → Server API → Information gathering and AI processing
                                      ↓
                      Validated response and source links → Reader
```

The interface lives in [app/DrugSearch.tsx](app/DrugSearch.tsx). Server-side routes live in [app/api](app/api/).

## Run locally

### Requirements

- Node.js **22.13 or newer**, as specified in [package.json](package.json).
- npm.
- An OpenRouter API key with access to the configured model.

### 1. Clone and install

```bash
git clone https://github.com/RathaTart/drugbrief.git
cd drugbrief
npm install
```

### 2. Configure

Copy [.env.example](.env.example) to `.env.local`:

```bash
cp .env.example .env.local
```

On PowerShell, use `Copy-Item .env.example .env.local`.

| Variable | Purpose |
| --- | --- |
| `OPENROUTER_API_KEY` | Required provider credential |
| `OPENROUTER_MODEL` | Model supported by your account and the application |
| `OPENFDA_API_KEY` | Optional key for higher public-service limits |
| `NCBI_API_KEY` | Optional NCBI key |
| `NCBI_CONTACT_EMAIL` | Optional contact email for NCBI requests |
| `SITE_URL` | Application URL for the environment |

The example model may differ from the live deployment. Check its availability before using it. Never commit `.env.local` or real credentials.

### 3. Start

```bash
npm run dev
```

Open the URL printed in the terminal. Try a drug name such as `Paracetamol`; do not include patient names or personal information.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local development |
| `npm run build` | Production build |
| `npm start` | Run built application |
| `npm run lint` | Run ESLint |
| `npm run deploy:cloudflare` | Build and deploy through Wrangler |

Deployment requires the intended Cloudflare account, project configuration, and server-side secrets. Local environment files do not configure production secrets automatically. See [package.json](package.json) for the scripts.

## Project structure

```text
app/
├── DrugSearch.tsx    # Search interface and results
├── api/             # Server routes
├── globals.css      # Styling
├── layout.tsx       # Shared layout
└── page.tsx         # Entry page
docs/screenshots/    # Website captures
.env.example        # Configuration template
```

## Limitations

DrugBrief provides general information, not diagnosis or prescribing advice. AI summaries can contain errors; verify cited sources and consult qualified healthcare professionals for medical decisions. Provider availability, limits, and costs depend on configured services. The live deployment and this repository may use different model settings or code revisions.

## สรุปภาษาไทย

DrugBrief เป็นเว็บค้นข้อมูลยาด้วยชื่อภาษาไทยหรือภาษาอังกฤษ พร้อมสรุปให้อ่านง่ายและลิงก์อ้างอิงสำหรับตรวจสอบข้อมูล

- [เปิดใช้งานเว็บไซต์](https://drugbrief.ratha-tart.workers.dev/)
- ตั้งค่า API key ใน `.env.local` แล้วใช้ `npm run dev` เพื่อรันในเครื่อง
- ไม่ควรกรอกข้อมูลส่วนบุคคลหรือข้อมูลผู้ป่วย
- ข้อมูลไม่ใช้แทนการวินิจฉัยหรือคำแนะนำจากแพทย์และเภสัชกร

## Contributing

Open an issue with reproduction steps or a clear suggestion. Do not include patient information, API keys, or private logs. For a pull request, explain the change and include relevant lint/build results.
