// app/layout.tsx
import type { Metadata, Viewport } from 'next';
import './globals.css';
import BottomNav from '@/components/BottomNav';

export const metadata: Metadata = {
  title: 'モバイル管理ポータル',
  description: 'Next.js BFF + Spring Boot モバイルアプリ',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: '管理ポータル',
  },
};

export const viewport: Viewport = {
  themeColor: '#2563EB',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1, // スマホ入力時の意図しないズーム防止
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="min-h-screen bg-gray-50 pb-16 antialiased dark:bg-gray-950">
        <main>{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}