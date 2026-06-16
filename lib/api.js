import { createClient } from '@/lib/supabase/server';

export async function requireUserAndSalon() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('로그인이 필요합니다.');

  const { data: salon, error: salonError } = await supabase
    .from('salons')
    .select('*')
    .eq('owner_user_id', user.id)
    .single();

  if (salonError || !salon) throw new Error('워크스페이스가 없습니다. 회원가입 후 다시 시도해 주세요.');
  return { supabase, user, salon };
}

export function badRequest(message, status = 400) {
  return Response.json({ error: message }, { status });
}
