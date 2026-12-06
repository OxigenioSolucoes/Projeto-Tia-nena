-- RLS em todas as tabelas. Acesso: somente o dono (app_owner) autenticado.
-- anon não tem política nenhuma. Página pública de assinatura e OTP: só via servidor (service_role).
do $$
declare t text;
begin
  foreach t in array array['app_owner','configuracoes','redes_sociais','origens_cliente','categorias_indicador',
    'servicos','modelos_contrato','indicadoras','clientes','contratos','eventos','anexos','auditoria','otp','melhorias']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on table public.%I from anon', t);
  end loop;

  foreach t in array array['configuracoes','redes_sociais','origens_cliente','categorias_indicador',
    'servicos','indicadoras','clientes','contratos','eventos','anexos','melhorias']
  loop
    execute format($p$create policy dono_select on public.%I for select to authenticated using ((select private.is_owner()))$p$, t);
    execute format($p$create policy dono_insert on public.%I for insert to authenticated with check ((select private.is_owner()))$p$, t);
    execute format($p$create policy dono_update on public.%I for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()))$p$, t);
    execute format($p$create policy dono_delete on public.%I for delete to authenticated using ((select private.is_owner()))$p$, t);
  end loop;
end $$;

-- modelos: sem exclusão física (histórico de versões)
create policy dono_select on public.modelos_contrato for select to authenticated using ((select private.is_owner()));
create policy dono_insert on public.modelos_contrato for insert to authenticated with check ((select private.is_owner()));
create policy dono_update on public.modelos_contrato for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
revoke delete, truncate on public.modelos_contrato from authenticated;

-- app_owner: o dono só vê a própria linha; inclusão só pelo painel do Supabase / service_role
create policy dono_select on public.app_owner for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete, truncate on public.app_owner from authenticated;

-- auditoria: somente leitura e inclusão
create policy dono_select on public.auditoria for select to authenticated using ((select private.is_owner()));
create policy dono_insert on public.auditoria for insert to authenticated with check ((select private.is_owner()));
revoke update, delete, truncate on public.auditoria from authenticated;

-- otp: sem política -> só service_role
revoke all on public.otp from authenticated;

revoke all on sequence public.contratos_numero_seq, public.eventos_numero_seq from anon;
