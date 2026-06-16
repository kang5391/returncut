'use client';

import { useMemo, useState } from 'react';

function fmtWon(value) {
  return new Intl.NumberFormat('ko-KR').format(Number(value || 0)) + '원';
}

function buildMessage(customer, risk, designerName, tone='normal') {
  const opening = tone === 'soft'
    ? `${customer.name} 고객님, 안녕하세요. ${designerName || '담당'} 디자이너입니다.`
    : tone === 'direct'
    ? `${customer.name} 고객님 안녕하세요. ${designerName || '담당'} 디자이너입니다.`
    : `${customer.name} 고객님 안녕하세요, ${designerName || '담당'} 디자이너입니다.`;

  const serviceHint = risk.serviceName.includes('염색')
    ? '컬러 유지감과 뿌리 경계가 보이기 전에 정리하시면 훨씬 깔끔합니다.'
    : risk.serviceName.includes('펌')
    ? '지금쯤 컬의 탄력과 손질감이 달라질 수 있어 한 번 점검받으시면 좋습니다.'
    : risk.serviceName.includes('커트')
    ? '스타일 라인이 흐트러지기 전에 다듬으시면 관리가 훨씬 편해집니다.'
    : '지금 시점에 한 번 점검하시면 만족도가 높아집니다.';

  const timing = risk.days > risk.cycle
    ? '슬슬 다음 방문 타이밍이 되어 연락드렸습니다.'
    : '미리 다음 방문 일정 잡아두시면 원하시는 시간대로 예약하시기 좋습니다.';

  const ending = tone === 'direct'
    ? '가능하신 시간 답장 주시면 바로 일정 맞춰드리겠습니다 🙂'
    : tone === 'soft'
    ? '편하실 때 답장 주시면 고객님 일정에 맞춰 도와드리겠습니다 🙂'
    : '편하신 시간 알려주시면 일정 맞춰드리겠습니다 🙂';

  return `${opening}\n\n지난 ${risk.serviceName} 이후 ${risk.days}일 정도 지나 ${timing}\n${serviceHint}\n\n${ending}`;
}

export default function WorkspaceClient({ page, workspace }) {
  const [customerForm, setCustomerForm] = useState({ id: '', name: '', phone: '', primary_designer_id: workspace.designers[0]?.id || '', memo: '' });
  const [visitForm, setVisitForm] = useState({ customer_id: workspace.customers[0]?.id || '', designer_id: workspace.designers[0]?.id || '', service_id: workspace.services[0]?.id || '', visit_date: '2026-06-16', amount: '', rebooked: 'true', notes: '' });
  const [messageCustomerId, setMessageCustomerId] = useState(workspace.customers[0]?.id || '');
  const [messageTone, setMessageTone] = useState('normal');
  const [riskFilter, setRiskFilter] = useState('all');
  const [designerFilter, setDesignerFilter] = useState('all');
  const [keyword, setKeyword] = useState('');

  const metrics = useMemo(() => {
    const high = workspace.risks.filter((x) => x.risk.level === 'high');
    const recoverable = high.reduce((sum, x) => sum + x.risk.amount, 0);
    const avgRate = workspace.designerStats.length
      ? Math.round(workspace.designerStats.reduce((sum, row) => sum + row.rebookRate, 0) / workspace.designerStats.length)
      : 0;
    return {
      customerCount: workspace.customers.length,
      highCount: high.length,
      recoverable,
      avgRate
    };
  }, [workspace]);

  const filteredRisks = useMemo(() => {
    return workspace.risks
      .filter((row) => riskFilter === 'all' || row.risk.level === riskFilter)
      .filter((row) => designerFilter === 'all' || row.customer.primary_designer_id === designerFilter)
      .filter((row) => !keyword || row.customer.name.includes(keyword));
  }, [workspace, riskFilter, designerFilter, keyword]);

  const selectedMessageCustomer = workspace.customers.find((x) => x.id === messageCustomerId);
  const selectedRiskRow = workspace.risks.find((x) => x.customer.id === messageCustomerId);
  const messagePreview = selectedMessageCustomer && selectedRiskRow
    ? buildMessage(selectedMessageCustomer, selectedRiskRow.risk, workspace.designers.find((d) => d.id === selectedMessageCustomer.primary_designer_id)?.name, messageTone)
    : '고객을 먼저 등록해 주세요.';

  const refreshAfter = () => window.location.reload();

  const postJSON = async (url, body, method = 'POST') => {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || '요청에 실패했습니다.');
    return json;
  };

  const onSaveCustomer = async () => {
    try {
      await postJSON('/api/customers', customerForm, customerForm.id ? 'PUT' : 'POST');
      refreshAfter();
    } catch (error) {
      alert(error.message);
    }
  };

  const onSaveVisit = async () => {
    try {
      await postJSON('/api/visits', {
        ...visitForm,
        amount: Number(visitForm.amount),
        rebooked: visitForm.rebooked === 'true'
      });
      refreshAfter();
    } catch (error) {
      alert(error.message);
    }
  };

  const onSaveDesigner = async () => {
    const name = prompt('디자이너명을 입력해 주세요.');
    if (!name) return;
    try {
      await postJSON('/api/designers', { name });
      refreshAfter();
    } catch (error) {
      alert(error.message);
    }
  };

  const onSaveService = async (name, cycle) => {
    try {
      await postJSON('/api/services', { name, default_cycle_days: Number(cycle) });
      refreshAfter();
    } catch (error) {
      alert(error.message);
    }
  };

  const onSaveSalon = async (name) => {
    try {
      await postJSON('/api/bootstrap', { salonName: name }, 'PATCH');
      refreshAfter();
    } catch (error) {
      alert(error.message);
    }
  };

  const onSaveMessage = async (status = 'generated') => {
    if (!selectedMessageCustomer) return;
    try {
      await postJSON('/api/messages', {
        customer_id: selectedMessageCustomer.id,
        designer_id: selectedMessageCustomer.primary_designer_id,
        status,
        message_text: messagePreview
      });
      if (status === 'copied') await navigator.clipboard.writeText(messagePreview);
      refreshAfter();
    } catch (error) {
      alert(error.message);
    }
  };

  const renderDashboard = () => (
    <>
      <div className="hero">
        <h2>오늘 바로 연락해야 할 고객을 보여드립니다</h2>
        <p>이탈 위험 점수, 회수 가능 매출, 디자이너별 재예약률을 한 번에 확인하실 수 있습니다.</p>
      </div>
      <div className="kpi-grid">
        <div className="kpi"><div className="label">총 고객</div><div className="value">{metrics.customerCount}명</div><div className="hint">등록 고객 기준</div></div>
        <div className="kpi"><div className="label">고위험 고객</div><div className="value">{metrics.highCount}명</div><div className="hint">오늘 바로 연락 권장</div></div>
        <div className="kpi"><div className="label">회수 가능 예상 매출</div><div className="value">{fmtWon(metrics.recoverable)}</div><div className="hint">고위험 고객 기준</div></div>
        <div className="kpi"><div className="label">평균 재예약률</div><div className="value">{metrics.avgRate}%</div><div className="hint">디자이너 전체 평균</div></div>
      </div>
      <div className="layout-2">
        <div className="card">
          <div className="head"><h3>이탈 위험 고객 TOP 10</h3></div>
          {workspace.risks.length ? (
            <table><thead><tr><th>고객</th><th>최근 시술</th><th>경과일</th><th>위험도</th></tr></thead><tbody>{workspace.risks.slice(0, 10).map((row) => <tr key={row.customer.id}><td>{row.customer.name}</td><td>{row.risk.serviceName}</td><td>{row.risk.days}일</td><td><span className={`pill ${row.risk.level}`}>{row.risk.label} · {row.risk.score}</span></td></tr>)}</tbody></table>
          ) : <div className="empty">데이터를 먼저 입력해 주세요.</div>}
        </div>
        <div className="card">
          <div className="head"><h3>디자이너 재예약률</h3></div>
          {workspace.designerStats.length ? workspace.designerStats.map((row) => <div className="item" key={row.id}><div className="between"><strong>{row.name}</strong><strong>{row.rebookRate}%</strong></div><div className="progress"><span style={{ width: `${row.rebookRate}%` }} /></div><div className="muted" style={{ marginTop: 8 }}>방문 {row.visits}건 · 고객 {row.uniqueCustomers}명 · 평균 객단가 {fmtWon(row.avgAmount)}</div></div>) : <div className="empty">디자이너를 먼저 등록해 주세요.</div>}
        </div>
      </div>
    </>
  );

  const renderRisk = () => (
    <div className="card">
      <div className="toolbar">
        <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}><option value="all">전체 위험도</option><option value="high">고위험</option><option value="mid">중위험</option><option value="low">저위험</option></select>
        <select value={designerFilter} onChange={(e) => setDesignerFilter(e.target.value)}><option value="all">전체 디자이너</option>{workspace.designers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="고객명 검색" />
      </div>
      {filteredRisks.length ? <table><thead><tr><th>고객</th><th>담당</th><th>최근 시술</th><th>최근 방문</th><th>기본 주기</th><th>위험도</th></tr></thead><tbody>{filteredRisks.map((row) => <tr key={row.customer.id}><td>{row.customer.name}</td><td>{workspace.designers.find((d) => d.id === row.customer.primary_designer_id)?.name || '-'}</td><td>{row.risk.serviceName}</td><td>{row.risk.days}일 전</td><td>{row.risk.cycle}일</td><td><span className={`pill ${row.risk.level}`}>{row.risk.label} · {row.risk.score}</span></td></tr>)}</tbody></table> : <div className="empty">조건에 맞는 고객이 없습니다.</div>}
    </div>
  );

  const renderCustomers = () => (
    <div className="layout-2">
      <div className="card">
        <div className="head"><h3>고객 목록</h3><span className="muted">{workspace.customers.length}명</span></div>
        {workspace.risks.length ? workspace.risks.map((row) => <div className="item" key={row.customer.id}><div className="between"><div><strong>{row.customer.name}</strong> <span className={`pill ${row.risk.level}`}>{row.risk.label}</span><div className="muted" style={{ marginTop: 6 }}>{workspace.designers.find((d) => d.id === row.customer.primary_designer_id)?.name || '-'} 디자이너 · {row.customer.phone || '-'}</div></div><button className="btn secondary" onClick={() => setCustomerForm({ id: row.customer.id, name: row.customer.name, phone: row.customer.phone || '', primary_designer_id: row.customer.primary_designer_id || '', memo: row.customer.memo || '' })}>수정</button></div></div>) : <div className="empty">고객을 먼저 등록해 주세요.</div>}
      </div>
      <div className="card">
        <h3>고객 등록 / 수정</h3>
        <div className="grid2">
          <label>고객명<input value={customerForm.name} onChange={(e) => setCustomerForm((p) => ({ ...p, name: e.target.value }))} /></label>
          <label>연락처<input value={customerForm.phone} onChange={(e) => setCustomerForm((p) => ({ ...p, phone: e.target.value }))} /></label>
        </div>
        <div className="grid2">
          <label>담당 디자이너<select value={customerForm.primary_designer_id} onChange={(e) => setCustomerForm((p) => ({ ...p, primary_designer_id: e.target.value }))}>{workspace.designers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <label>특이사항<input value={customerForm.memo} onChange={(e) => setCustomerForm((p) => ({ ...p, memo: e.target.value }))} /></label>
        </div>
        <div className="form-actions"><button className="btn primary" onClick={onSaveCustomer}>고객 저장</button><button className="btn secondary" onClick={() => setCustomerForm({ id: '', name: '', phone: '', primary_designer_id: workspace.designers[0]?.id || '', memo: '' })}>초기화</button></div>
      </div>
    </div>
  );

  const renderVisits = () => (
    <div className="layout-2">
      <div className="card">
        <h3>방문 기록 입력</h3>
        <div className="grid2">
          <label>고객<select value={visitForm.customer_id} onChange={(e) => setVisitForm((p) => ({ ...p, customer_id: e.target.value }))}>{workspace.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>디자이너<select value={visitForm.designer_id} onChange={(e) => setVisitForm((p) => ({ ...p, designer_id: e.target.value }))}>{workspace.designers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        </div>
        <div className="grid3">
          <label>시술<select value={visitForm.service_id} onChange={(e) => setVisitForm((p) => ({ ...p, service_id: e.target.value }))}>{workspace.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label>방문일<input type="date" value={visitForm.visit_date} onChange={(e) => setVisitForm((p) => ({ ...p, visit_date: e.target.value }))} /></label>
          <label>결제금액<input type="number" value={visitForm.amount} onChange={(e) => setVisitForm((p) => ({ ...p, amount: e.target.value }))} /></label>
        </div>
        <div className="grid2">
          <label>재예약 여부<select value={visitForm.rebooked} onChange={(e) => setVisitForm((p) => ({ ...p, rebooked: e.target.value }))}><option value="true">재예약함</option><option value="false">재예약 안 함</option></select></label>
          <label>메모<input value={visitForm.notes} onChange={(e) => setVisitForm((p) => ({ ...p, notes: e.target.value }))} /></label>
        </div>
        <div className="form-actions"><button className="btn primary" onClick={onSaveVisit}>방문 기록 저장</button></div>
      </div>
      <div className="card">
        <div className="head"><h3>최근 방문 기록</h3><span className="muted">{workspace.visits.length}건</span></div>
        {workspace.visits.length ? workspace.visits.slice(0, 20).map((row) => <div className="item" key={row.id}><div className="between"><strong>{workspace.customers.find((c) => c.id === row.customer_id)?.name || '-'}</strong><span>{row.visit_date}</span></div><div className="muted" style={{ marginTop: 6 }}>{workspace.designers.find((d) => d.id === row.designer_id)?.name || '-'} · {workspace.services.find((s) => s.id === row.service_id)?.name || '-'} · {fmtWon(row.amount)} · {row.rebooked ? '재예약함' : '재예약 안 함'}</div></div>) : <div className="empty">방문 기록이 없습니다.</div>}
      </div>
    </div>
  );

  const renderMessages = () => (
    <div className="layout-2">
      <div className="card">
        <h3>재방문 메시지 생성</h3>
        <div className="grid2">
          <label>고객<select value={messageCustomerId} onChange={(e) => setMessageCustomerId(e.target.value)}>{workspace.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>톤<select value={messageTone} onChange={(e) => setMessageTone(e.target.value)}><option value="soft">부드럽게</option><option value="normal">일반</option><option value="direct">조금 더 직접적으로</option></select></label>
        </div>
        <div className="message">{messagePreview}</div>
        <div className="form-actions"><button className="btn primary" onClick={() => onSaveMessage('copied')}>메시지 저장 후 복사</button><button className="btn secondary" onClick={() => onSaveMessage('generated')}>생성 이력 저장</button></div>
      </div>
      <div className="card">
        <div className="head"><h3>메시지 이력</h3><span className="muted">최근 20건</span></div>
        {workspace.messageLogs.length ? workspace.messageLogs.map((row) => <div className="item" key={row.id}><div className="between"><strong>{workspace.customers.find((c) => c.id === row.customer_id)?.name || '-'}</strong><span className="pill low">{row.status}</span></div><div className="muted" style={{ marginTop: 6 }}>{String(row.created_at).slice(0, 16).replace('T', ' ')}</div><div style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>{row.message_text}</div></div>) : <div className="empty">메시지 이력이 없습니다.</div>}
      </div>
    </div>
  );

  const renderSettings = () => {
    let serviceName = '';
    let serviceCycle = '';
    return (
      <div className="layout-2">
        <div className="card">
          <h3>매장 설정</h3>
          <label>매장명<input defaultValue={workspace.salon?.name || ''} id="salon-name-inline" /></label>
          <div className="form-actions"><button className="btn primary" onClick={() => onSaveSalon(document.getElementById('salon-name-inline').value)}>매장 정보 저장</button></div>
          <div style={{ height: 20 }} />
          <h3>시술 추가</h3>
          <div className="grid2">
            <label>시술명<input onChange={(e) => { serviceName = e.target.value; }} id="service-name-inline" /></label>
            <label>기본 재방문 주기(일)<input type="number" onChange={(e) => { serviceCycle = e.target.value; }} id="service-cycle-inline" /></label>
          </div>
          <div className="form-actions"><button className="btn primary" onClick={() => onSaveService(document.getElementById('service-name-inline').value, document.getElementById('service-cycle-inline').value)}>시술 저장</button><button className="btn secondary" onClick={onSaveDesigner}>디자이너 추가</button></div>
        </div>
        <div className="card">
          <div className="head"><h3>시술 목록</h3></div>
          {workspace.services.length ? workspace.services.map((row) => <div key={row.id} className="item between"><div><strong>{row.name}</strong><div className="muted">기본 주기 {row.default_cycle_days}일</div></div></div>) : <div className="empty">시술을 먼저 추가해 주세요.</div>}
          <div style={{ height: 20 }} />
          <div className="head"><h3>디자이너 목록</h3></div>
          {workspace.designers.length ? workspace.designers.map((row) => <div key={row.id} className="item"><strong>{row.name}</strong></div>) : <div className="empty">디자이너를 먼저 등록해 주세요.</div>}
        </div>
      </div>
    );
  };

  const renderPricing = () => (
    <div className="pricing">
      <div className="card plan"><h3>Starter</h3><div className="muted">1인 미용실</div><div className="price">월 39,000원</div><div>고객 300명 · 디자이너 3명 · 위험 고객 분석</div></div>
      <div className="card plan popular"><h3>Growth</h3><div className="muted">소형 매장</div><div className="price">월 79,000원</div><div>고객 2,000명 · 디자이너 10명 · 재예약률 대시보드</div></div>
      <div className="card plan"><h3>Pro</h3><div className="muted">다인 매장</div><div className="price">월 149,000원</div><div>자동 발송 · 연동 확장 · 다지점 대응</div></div>
    </div>
  );

  if (!workspace.salon && page !== 'pricing') {
    return <div className="card"><h3>초기 워크스페이스가 없습니다</h3><p className="muted">회원가입 직후 `/api/bootstrap` 이 실행되지 않았다면 Settings 또는 회원가입 플로우를 다시 확인해 주세요.</p></div>;
  }

  const renderMap = {
    dashboard: renderDashboard,
    customers: renderCustomers,
    visits: renderVisits,
    messages: renderMessages,
    settings: renderSettings,
    pricing: renderPricing,
    risk: renderRisk
  };

  return renderMap[page] ? renderMap[page]() : renderDashboard();
}
