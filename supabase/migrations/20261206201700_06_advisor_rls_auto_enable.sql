-- Função de event trigger (ensure_rls) da plataforma: não precisa ser chamável via API.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
comment on table public.otp is 'Sem políticas de propósito: acesso exclusivo do servidor (service_role).';
