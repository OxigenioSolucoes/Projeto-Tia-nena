-- Permissões explícitas: sem elas o RLS nem chega a ser avaliado (42501 permission denied).
-- O acesso por linha continua restrito à dona pelas políticas RLS. anon não recebe nada.
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on table
  public.anexos, public.categorias_indicador, public.clientes, public.configuracoes,
  public.contratos, public.eventos, public.indicadoras, public.links_assinatura,
  public.melhorias, public.origens_cliente, public.redes_sociais, public.servicos
  to authenticated;
grant select on table public.app_owner to authenticated;
grant select, insert on table public.auditoria to authenticated;
grant select, insert, update on table public.modelos_contrato to authenticated;
-- public.otp: só o servidor.

grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
