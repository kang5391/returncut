import { requireUserAndSalon, badRequest } from '@/lib/api';

export async function POST(request) {
  try {
    const body = await request.json();
    if (!body.customer_id || !body.visit_date) return badRequest('고객과 방문일이 필요합니다.');
    const { supabase, salon } = await requireUserAndSalon();
    const payload = {
      salon_id: salon.id,
      customer_id: body.customer_id,
      designer_id: body.designer_id || null,
      service_id: body.service_id || null,
      visit_date: body.visit_date,
      amount: Number(body.amount || 0),
      rebooked: Boolean(body.rebooked),
      notes: body.notes || null
    };
    const { data, error } = await supabase.from('visits').insert(payload).select('*').single();
    if (error) return badRequest(error.message);
    return Response.json({ ok: true, visit: data });
  } catch (error) {
    return badRequest(error.message || '방문 기록 저장에 실패했습니다.', 401);
  }
}
