import { requireUserAndSalon, badRequest } from '@/lib/api';

export async function POST(request) {
  try {
    const { name, default_cycle_days } = await request.json();
    if (!name) return badRequest('시술명이 필요합니다.');
    const { supabase, salon } = await requireUserAndSalon();
    const payload = { salon_id: salon.id, name, default_cycle_days: Number(default_cycle_days || 30) };
    const { data, error } = await supabase.from('services').insert(payload).select('*').single();
    if (error) return badRequest(error.message);
    return Response.json({ ok: true, service: data });
  } catch (error) {
    return badRequest(error.message || '시술 저장에 실패했습니다.', 401);
  }
}
