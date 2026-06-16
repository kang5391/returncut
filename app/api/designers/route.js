import { requireUserAndSalon, badRequest } from '@/lib/api';

export async function POST(request) {
  try {
    const { name } = await request.json();
    if (!name) return badRequest('디자이너명이 필요합니다.');
    const { supabase, salon } = await requireUserAndSalon();
    const { data, error } = await supabase.from('designers').insert({ salon_id: salon.id, name }).select('*').single();
    if (error) return badRequest(error.message);
    return Response.json({ ok: true, designer: data });
  } catch (error) {
    return badRequest(error.message || '디자이너 저장에 실패했습니다.', 401);
  }
}
