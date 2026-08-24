import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
  title: 'DrugBrief | ค้นข้อมูลยาพร้อมแหล่งอ้างอิง',
  description: 'ค้นและสรุปข้อมูลยาภาษาไทยสำหรับบุคลากรสุขภาพ พร้อมลิงก์อ้างอิงจากแหล่งข้อมูลที่เชื่อถือได้',
  openGraph: { title: 'DrugBrief | ค้นข้อมูลยา', description: 'ข้อมูลยาที่อ่านง่าย พร้อมแหล่งอ้างอิงที่ตรวจสอบได้', type: 'website', images: ['/og.png'] },
  twitter: { card: 'summary_large_image', title: 'DrugBrief | ค้นข้อมูลยา', description: 'ข้อมูลยาที่อ่านง่าย พร้อมแหล่งอ้างอิงที่ตรวจสอบได้', images: ['/og.png'] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
