'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', salonName: '' });

  const onChange = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = createClient();
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: form.email,
          password: form.password
        });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            data: { name: form.name }
          }
        });
        if (error) throw error;
        if (!data.session) {
          throw new Error('이메일 확인이 켜져 있습니다. MVP에서는 Supabase Auth의 Confirm email을 OFF로 두시는 것을 권장드립니다.');
        }
        const res = await fetch('/api/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: form.name, salonName: form.salonName })
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || '초기 워크스페이스 생성에 실패했습니다.');
      }
      router.push('/dashboard');
      router.refresh();
    } catch (error) {
      alert(error.message || '인증 처리 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="brand-title">리턴컷</div>
      <div className="brand-sub">원장님, 예약을 새로 받게 해주는 앱이 아니라 기존 손님이 다시 오게 만드는 앱입니다.</div>
      <div className="tabset">
        <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')} type="button">로그인</button>
        <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')} type="button">회원가입</button>
      </div>
      <form onSubmit={onSubmit}>
        {mode === 'register' && (
          <div className="grid2">
            <label>원장님 이름<input value={form.name} onChange={onChange('name')} required={mode === 'register'} /></label>
            <label>매장명<input value={form.salonName} onChange={onChange('salonName')} required={mode === 'register'} /></label>
          </div>
        )}
        <div className="grid2">
          <label>이메일<input type="email" value={form.email} onChange={onChange('email')} required /></label>
          <label>비밀번호<input type="password" value={form.password} onChange={onChange('password')} required /></label>
        </div>
        <div className="form-actions">
          <button className="btn primary" disabled={loading} type="submit">{loading ? '처리 중...' : mode === 'login' ? '로그인' : '회원가입 후 시작'}</button>
        </div>
      </form>
      <div className="muted" style={{ marginTop: 12, fontSize: 13 }}>배포 전에는 Authentication &gt; Email에서 Confirm email 설정을 먼저 확인해 주세요.</div>
    </div>
  );
}
