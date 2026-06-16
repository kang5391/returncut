import { requireUserAndSalon, badRequest } from '@/lib/api';

export async function POST(request) {
  try {
    const body = await request.json();
    if (!body.customer_id || !body.message_text) return badRequest('고객과 메시지 내용이 필요합니다.');
    const { supabase, salon } = await requireUserAndSalon();
    const payload = {
      salon_id: salon.id,
      customer_id: body.customer_id,
      designer_id: body.designer_id || null,
      status: body.status || 'generated',
      channel: body.channel || 'manual',
      message_text: body.message_text
    };
    const { data, error } = await supabase.from('message_logs').insert(payload).select('*').single();
    if (error) return badRequest(error.message);
    return Response.json({ ok: true, message: data });
  } catch (error) {
    return badRequest(error.message || '메시지 저장에 실패했습니다.', 401);
  }
}
