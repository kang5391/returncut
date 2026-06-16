import { createClient } from '@/lib/supabase/server';
import { requireUserAndSalon, badRequest } from '@/lib/api';

const defaultServices = [
  { name: '여성 커트', default_cycle_days: 35 },
  { name: '뿌리 염색', default_cycle_days: 30 },
  { name: '셋팅 펌', default_cycle_days: 60 }
];

export async function POST(request) {
  try {
    const { name, salonName } = await request.json();
    if (!name || !salonName) return badRequest('이름과 매장명이 필요합니다.');

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return badRequest('로그인이 필요합니다.', 401);

    await supabase.from('profiles').upsert({ id: user.id, name, email: user.email }, { onConflict: 'id' });

    const { data: existingSalon } = await supabase
      .from('salons')
      .select('*')
      .eq('owner_user_id', user.id)
      .maybeSingle();

    let salon = existingSalon;
    if (!existingSalon) {
      const { data: createdSalon, error: salonError } = await supabase
        .from('salons')
        .insert({ owner_user_id: user.id, name: salonName })
        .select('*')
        .single();
      if (salonError) return badRequest(salonError.message);
      salon = createdSalon;

      await supabase.from('designers').insert({ salon_id: salon.id, name });
      await supabase.from('services').insert(defaultServices.map((service) => ({ ...service, salon_id: salon.id })));
      await supabase.from('subscriptions').insert({ salon_id: salon.id, plan_name: 'trial', status: 'trial' });
    }

    return Response.json({ ok: true, salon });
  } catch (error) {
    return badRequest(error.message || '초기화 중 오류가 발생했습니다.');
  }
}

export async function PATCH(request) {
  try {
    const { salonName } = await request.json();
    if (!salonName) return badRequest('매장명이 필요합니다.');
    const { supabase, salon } = await requireUserAndSalon();
    const { data, error } = await supabase.from('salons').update({ name: salonName }).eq('id', salon.id).select('*').single();
    if (error) return badRequest(error.message);
    return Response.json({ ok: true, salon: data });
  } catch (error) {
    return badRequest(error.message || '매장 저장에 실패했습니다.', 401);
  }
}
