-- Esquema privado (não exposto pela API) para funções auxiliares
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- Enums (fonte: prompt v3.9 + 01_Config.gs)
create type public.tipo_pessoa as enum ('PF','PJ');
create type public.status_contrato as enum ('RASCUNHO','ENVIADO','VISUALIZADO','ASSINADO','CANCELADO','EXPIRADO');
create type public.tipo_ensaio as enum ('Gestante','Newborn','Parto','Família','Evento','Outro');
create type public.forma_pagamento as enum ('PIX','Cartão de Crédito','Transferência');
create type public.autorizacao_imagem as enum ('AUTORIZA','NÃO AUTORIZA');
create type public.local_tipo as enum ('Estúdio','Domicílio','Hospital','Externo');
create type public.area_melhoria as enum ('Contratos','Serviços','Clientes','Agenda','Modelo do contrato','Assinatura do cliente','Novidade / ideia nova','Outros');
create type public.tipo_melhoria as enum ('TEXTO','AUDIO','TEXTO+AUDIO');
create type public.status_melhoria as enum ('NOVA','EM ANÁLISE','FEITA','DESCARTADA');

-- Dono do app (uso de uma só pessoa). Linha inserida manualmente após criar o usuário no Auth.
create table public.app_owner (
  user_id uuid primary key references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);
comment on table public.app_owner is 'Usuários (auth.users) com acesso ao Painel. Uso de uma só pessoa (Rose).';

create or replace function private.is_owner()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.app_owner o where o.user_id = auth.uid());
$$;
revoke all on function private.is_owner() from public, anon;
grant execute on function private.is_owner() to authenticated;

-- Validação de CPF (dígitos verificadores, apenas números)
create or replace function private.cpf_valido(p text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare s int; d1 int; d2 int; i int;
begin
  if p is null then return true; end if;
  if p !~ '^[0-9]{11}$' or p ~ '^(.)\1{10}$' then return false; end if;
  s := 0; for i in 1..9 loop s := s + substr(p,i,1)::int * (11 - i); end loop;
  d1 := (s * 10) % 11; if d1 = 10 then d1 := 0; end if;
  s := 0; for i in 1..10 loop s := s + substr(p,i,1)::int * (12 - i); end loop;
  d2 := (s * 10) % 11; if d2 = 10 then d2 := 0; end if;
  return d1 = substr(p,10,1)::int and d2 = substr(p,11,1)::int;
end $$;

-- Validação de CNPJ numérico (dígitos verificadores, apenas números)
create or replace function private.cnpj_valido(p text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare w1 int[] := array[5,4,3,2,9,8,7,6,5,4,3,2]; w2 int[] := array[6,5,4,3,2,9,8,7,6,5,4,3,2];
        s int; r int; d1 int; d2 int; i int;
begin
  if p is null then return true; end if;
  if p !~ '^[0-9]{14}$' or p ~ '^(.)\1{13}$' then return false; end if;
  s := 0; for i in 1..12 loop s := s + substr(p,i,1)::int * w1[i]; end loop;
  r := s % 11; d1 := case when r < 2 then 0 else 11 - r end;
  s := 0; for i in 1..13 loop s := s + substr(p,i,1)::int * w2[i]; end loop;
  r := s % 11; d2 := case when r < 2 then 0 else 11 - r end;
  return d1 = substr(p,13,1)::int and d2 = substr(p,14,1)::int;
end $$;
grant execute on function private.cpf_valido(text), private.cnpj_valido(text) to authenticated, service_role;

-- Trigger de atualizado_em
create or replace function private.set_atualizado_em()
returns trigger language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
