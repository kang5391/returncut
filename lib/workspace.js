import { createClient } from '@/lib/supabase/server';

export function formatWon(value) {
  return new Intl.NumberFormat('ko-KR').format(Number(value || 0)) + '원';
}

export function daysSince(dateStr) {
  const today = new Date('2026-06-16');
  const d = new Date(dateStr);
  return Math.floor((today - d) / (1000 * 60 * 60 * 24));
}

export function buildWorkspaceState({ salon, designers, customers, services, visits, messageLogs }) {
  const serviceMap = new Map(services.map((x) => [x.id, x]));

  const visitsForCustomer = (customerId) =>
    visits
      .filter((v) => v.customer_id === customerId)
      .sort((a, b) => new Date(b.visit_date) - new Date(a.visit_date));

  const latestVisitForCustomer = (customerId) => visitsForCustomer(customerId)[0] || null;

  const averageAmount = (customerId) => {
    const rows = visits.filter((v) => v.customer_id === customerId);
    if (!rows.length) return 0;
    return Math.round(rows.reduce((sum, row) => sum + Number(row.amount || 0), 0) / rows.length);
  };

  const risks = customers
    .map((customer) => {
      const last = latestVisitForCustomer(customer.id);
      if (!last) {
        return {
          customer,
          risk: { score: 0, level: 'low', label: '미방문', days: 0, cycle: 0, amount: 0, serviceName: '기록 없음' }
        };
      }

      const service = serviceMap.get(last.service_id) || { name: '시술', default_cycle_days: 30 };
      const days = daysSince(last.visit_date);
      const cycle = Number(service.default_cycle_days || 30);
      const gap = days - cycle;
      const avg = averageAmount(customer.id);

      let score = 0;
      score += gap > 25 ? 50 : gap > 10 ? 32 : gap > 0 ? 18 : 6;
      score += last.rebooked ? 0 : 20;
      score += avg >= 180000 ? 10 : avg >= 100000 ? 6 : 2;
      score += visitsForCustomer(customer.id).length <= 1 ? 8 : 0;

      let level = 'low';
      let label = '저위험';
      if (score >= 70) {
        level = 'high';
        label = '고위험';
      } else if (score >= 40) {
        level = 'mid';
        label = '중위험';
      }

      return {
        customer,
        risk: {
          score,
          level,
          label,
          days,
          cycle,
          amount: avg,
          serviceName: service.name,
          rebooked: last.rebooked,
          lastVisit: last.visit_date
        }
      };
    })
    .sort((a, b) => b.risk.score - a.risk.score);

  const designerStats = designers
    .map((designer) => {
      const designerVisits = visits.filter((v) => v.designer_id === designer.id);
      const rebooked = designerVisits.filter((v) => v.rebooked).length;
      const uniqueCustomers = new Set(designerVisits.map((v) => v.customer_id)).size;
      const avgAmount = designerVisits.length
        ? Math.round(designerVisits.reduce((sum, v) => sum + Number(v.amount || 0), 0) / designerVisits.length)
        : 0;
      const rebookRate = designerVisits.length ? Math.round((rebooked / designerVisits.length) * 100) : 0;

      return {
        id: designer.id,
        name: designer.name,
        visits: designerVisits.length,
        rebookRate,
        uniqueCustomers,
        avgAmount
      };
    })
    .sort((a, b) => b.rebookRate - a.rebookRate);

  return { salon, designers, customers, services, visits, messageLogs, risks, designerStats };
}

export async function getWorkspaceData() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null, workspace: null };

  const { data: salon } = await supabase
    .from('salons')
    .select('*')
    .eq('owner_user_id', user.id)
    .single();

  if (!salon) {
    return { user, workspace: buildWorkspaceState({ salon: null, designers: [], customers: [], services: [], visits: [], messageLogs: [] }) };
  }

  const [designersRes, customersRes, servicesRes, visitsRes, logsRes] = await Promise.all([
    supabase.from('designers').select('*').eq('salon_id', salon.id).order('created_at', { ascending: false }),
    supabase.from('customers').select('*').eq('salon_id', salon.id).order('created_at', { ascending: false }),
    supabase.from('services').select('*').eq('salon_id', salon.id).order('created_at', { ascending: false }),
    supabase.from('visits').select('*').eq('salon_id', salon.id).order('visit_date', { ascending: false }),
    supabase.from('message_logs').select('*').eq('salon_id', salon.id).order('created_at', { ascending: false }).limit(20)
  ]);

  const workspace = buildWorkspaceState({
    salon,
    designers: designersRes.data || [],
    customers: customersRes.data || [],
    services: servicesRes.data || [],
    visits: visitsRes.data || [],
    messageLogs: logsRes.data || []
  });

  return { user, workspace };
}
