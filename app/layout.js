import './globals.css';

export const metadata = {
  title: '리턴컷',
  description: '기존 손님이 다시 오게 만드는 미용실 운영 SaaS'
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
