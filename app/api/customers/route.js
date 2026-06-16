import { requireUserAndSalon, badRequest } from '@/lib/api';

export async function POST(request) {
  try {
    const body = await request.json();
    if (!body.name) return badRequest('고객명이 필요합니다.');
    const { supabase, salon } = await requireUserAndSalon();
    const payload = {
      salon_id: salon.id,
      name: body.name,
      phone: body.phone || null,
      memo: body.memo || null,
      primary_designer_id: body.primary_designer_id || null
    };
    const { data, error } = await supabase.from('customers').insert(payload).select('*').single();
    if (error) return badRequest(error.message);
    return Response.json({ ok: true, customer: data });
  } catch (error) {
    return badRequest(error.message || '고객 저장에 실패했습니다.', 401);
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    if (!body.id) return badRequest('고객 ID가 필요합니다.');
    const { supabase, salon } = await requireUserAndSalon();
    const { data, error } = await supabase
      .from('customers')
      .update({
        name: body.name,
        phone: body.phone || null,
        memo: body.memo || null,
        primary_designer_id: body.primary_designer_id || null
      })
      .eq('id', body.id)
      .eq('salon_id', salon.id)
      .select('*')
      .single();
    if (error) return badRequest(error.message);
    return Response.json({ ok: true, customer: data });
  } catch (error) {
    return badRequest(error.message || '고객 수정에 실패했습니다.', 401);
  }
}
