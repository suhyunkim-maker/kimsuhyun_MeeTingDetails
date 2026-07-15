// src/app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';
import Navbar from '../components/layout/Navbar';

export const metadata: Metadata = {
  title: 'Meeting AI - 실시간 회의 녹음 및 AI 요약',
  description: 'Web Speech API 기반 실시간 음성 인식 회의록 작성 및 핵심 요약 서비스',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>
        <Navbar />
        <main className="app-container" style={{ padding: '2rem 1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
          {children}
        </main>
        <footer style={{ borderTop: '1px solid var(--border-primary)', padding: '1.5rem 0', marginTop: 'auto', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>
          <div className="app-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p>© 2026 Meeting AI. All rights reserved.</p>
            <p style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              Built for productivity 🚀
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
