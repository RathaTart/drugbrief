import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
  title: 'Ceftriaxone | รายงานยาสำหรับพยาบาล',
  description: 'รายงานยา Ceftriaxone แบบ 4 คำถาม: ข้อมูลทั่วไป กลไก ผลข้างเคียง และข้อควรระวัง พร้อมแหล่งอ้างอิง',
  openGraph: { title: 'Ceftriaxone | DrugBrief', description: 'รายงานยาสำหรับพยาบาลแบบ 4 คำถาม พร้อมแหล่งอ้างอิง', type: 'website', images: ['/og.png'] },
  twitter: { card: 'summary_large_image', title: 'Ceftriaxone | DrugBrief', description: 'รายงานยาสำหรับพยาบาลแบบ 4 คำถาม พร้อมแหล่งอ้างอิง', images: ['/og.png'] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
