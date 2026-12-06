-- Ajustes do MVP (React + Supabase): modelo em texto, dados da assinatura, link do contrato e dona do app.

-- 1) Modelo do contrato passa a ser texto no banco (conteudo); doc_ref (Google Docs) vira opcional.
alter table public.modelos_contrato alter column doc_ref drop not null;
alter table public.modelos_contrato
  add constraint modelos_doc_ou_conteudo check (doc_ref is not null or (conteudo is not null and btrim(conteudo) <> ''));

-- 2) Contrato: texto congelado no envio e dados de quem assinou (trilha de auditoria).
alter table public.contratos
  add column texto_final text,
  add column assinante_nome text,
  add column assinante_cpf text check (private.cpf_valido(assinante_cpf)),
  add column assinante_email text,
  add column assinante_ip text,
  add column assinante_user_agent text;

-- 3) Link legível de assinatura: só a dona lê (para reenviar). Em contratos fica só o hash do token.
create table public.links_assinatura (
  contrato_id uuid primary key references public.contratos(id) on delete cascade,
  token text not null check (length(token) >= 32),
  criado_em timestamptz not null default now()
);
alter table public.links_assinatura enable row level security;
alter table public.links_assinatura force row level security;
revoke all on table public.links_assinatura from anon;
create policy dono_select on public.links_assinatura for select to authenticated using ((select private.is_owner()));
create policy dono_insert on public.links_assinatura for insert to authenticated with check ((select private.is_owner()));
create policy dono_update on public.links_assinatura for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy dono_delete on public.links_assinatura for delete to authenticated using ((select private.is_owner()));

-- 4) OTP: controle de reenvio (mínimo 60 s entre envios, aplicado pela Edge Function).
alter table public.otp
  add column enviado_em timestamptz not null default now(),
  add column email text;

-- 5) Define a dona do app a partir do e-mail de um usuário do Supabase Auth.
--    Executável só pelo servidor/SQL Editor: select private.definir_dono('email@dominio');
create or replace function private.definir_dono(p_email text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  select id into v from auth.users where lower(email) = lower(btrim(p_email));
  if v is null then raise exception 'Usuário % não encontrado no Supabase Auth', p_email; end if;
  insert into public.app_owner (user_id) values (v) on conflict do nothing;
  return v;
end $$;
revoke all on function private.definir_dono(text) from public, anon, authenticated;
