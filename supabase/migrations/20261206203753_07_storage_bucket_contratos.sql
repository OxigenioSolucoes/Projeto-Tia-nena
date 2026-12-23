-- Bucket privado para PDFs e anexos dos contratos (substitui as pastas do Google Drive).
-- Caminhos: <contrato_id>/v<versao>/{rascunho|enviado|assinado}.pdf e <contrato_id>/anexos/<uuid>-<nome>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'contratos', 'contratos', false, 10485760,
  array[
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Somente a dona (app_owner) lê e grava. A página pública nunca acessa o bucket:
-- recebe da Edge Function uma URL assinada de curta duração.
create policy contratos_dono_select on storage.objects for select to authenticated
  using (bucket_id = 'contratos' and (select private.is_owner()));
create policy contratos_dono_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'contratos' and (select private.is_owner()));
create policy contratos_dono_update on storage.objects for update to authenticated
  using (bucket_id = 'contratos' and (select private.is_owner()))
  with check (bucket_id = 'contratos' and (select private.is_owner()));
create policy contratos_dono_delete on storage.objects for delete to authenticated
  using (bucket_id = 'contratos' and (select private.is_owner()));
