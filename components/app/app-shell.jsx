'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const menu = [
  ['dashboard', '대시보드'],
  ['risk', '이탈 위험'],
  ['customers', '고객'],
  ['visits', '방문 기록'],
  ['messages', '메시지'],
  ['settings', '설정'],
  ['pricing', '결제 플랜']
];

export default function AppShell({ salonName, userEmail, children }) {
  const pathname = usePathname();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-title">리턴컷</div>
        <div className="sidebar-copy">기존 손님이 다시 오게 만드는 미용실 매출 회수 도구</div>
        <div className="side-card">
          <div className="name">{salonName || '매장 미설정'}</div>
          <div className="sub">{userEmail}</div>
        </div>
        <nav className="nav">
          {menu.map(([path, label]) => (
            <Link key={path} href={`/${path}`} className={pathname === `/${path}` ? 'active' : ''}>
              {label}
            </Link>
          ))}
        </nav>
        <form action="/auth/signout" method="post" style={{ marginTop: 18 }}>
          <button className="btn secondary" style={{ width: '100%' }} type="submit">로그아웃</button>
        </form>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
