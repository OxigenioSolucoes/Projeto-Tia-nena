-- ===== CONFIG (chave/valor) =====
create table public.configuracoes (
  chave text primary key,
  valor text,
  descricao text,
  atualizado_em timestamptz not null default now()
);

-- ===== Listas editáveis pela Rose (antes em CONFIG como texto separado por vírgula) =====
create table public.redes_sociais (
  id smallint generated always as identity primary key,
  nome text not null unique,
  ordem int not null default 0,
  ativo boolean not null default true
);
create table public.origens_cliente (
  id smallint generated always as identity primary key,
  nome text not null unique,
  ordem int not null default 0,
  ativo boolean not null default true
);
create table public.categorias_indicador (
  id smallint generated always as identity primary key,
  nome text not null unique,
  ordem int not null default 0,
  ativo boolean not null default true
);

-- ===== SERVICOS (catálogo) =====
create table public.servicos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (btrim(nome) <> ''),
  tipo_ensaio public.tipo_ensaio not null,
  descricao text,
  valor_centavos bigint not null check (valor_centavos >= 0),
  duracao_horas numeric(5,2) check (duracao_horas >= 0),
  quantidade_fotos int check (quantidade_fotos >= 0),
  prazo_entrega_dias int check (prazo_entrega_dias >= 0),
  ativo boolean not null default true,
  ordem int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ===== MODELOS do contrato (versões) =====
create table public.modelos_contrato (
  versao int primary key check (versao > 0),
  doc_ref text not null,            -- ID do Google Docs ou caminho no Storage
  conteudo text,                    -- reservado: texto/HTML do modelo, se migrar do Google Docs
  ativo boolean not null default false,
  observacao_alteracao text not null check (btrim(observacao_alteracao) <> ''),
  criado_em timestamptz not null default now()
);
create unique index modelos_contrato_um_ativo on public.modelos_contrato (ativo) where ativo;

-- ===== INDICADORAS =====
create table public.indicadoras (
  id uuid primary key default gen_random_uuid(),
  resource_name_people text,
  nome text not null check (btrim(nome) <> ''),
  categoria_id smallint not null references public.categorias_indicador(id) on update cascade on delete restrict,
  telefone text,
  whatsapp text,
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  ativo boolean not null default true,
  observacao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create unique index indicadoras_people_uk on public.indicadoras (resource_name_people) where resource_name_people is not null;
create index indicadoras_categoria_idx on public.indicadoras (categoria_id);

-- ===== CLIENTES =====
create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  resource_name_people text,
  tipo_pessoa public.tipo_pessoa not null default 'PF',
  nome text not null check (btrim(nome) <> ''),          -- Nome / Razão social (vai no contrato)
  apelido text,                                          -- Apelido / Nome fantasia (nunca vai no contrato)
  cpf text check (private.cpf_valido(cpf)),              -- só dígitos
  cnpj text check (private.cnpj_valido(cnpj)),           -- 14 posições, alfanumérico aceito
  representante_nome text,
  representante_cpf text check (private.cpf_valido(representante_cpf)),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefone text,
  whatsapp text,
  redes_sociais jsonb not null default '{}'::jsonb check (jsonb_typeof(redes_sociais) = 'object'),
  cep text check (cep is null or cep ~ '^[0-9]{8}$'),
  endereco text,
  nacionalidade text,
  estado_civil text,
  data_nascimento date,
  observacoes text,
  origem_id smallint references public.origens_cliente(id) on update cascade on delete restrict,
  indicado_por_id uuid references public.indicadoras(id) on delete set null,
  origem_descricao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint clientes_pj_campos check (
    tipo_pessoa = 'PF'
    or (cnpj is not null and representante_nome is not null and btrim(representante_nome) <> '' and representante_cpf is not null)
  ),
  constraint clientes_pf_sem_cnpj check (tipo_pessoa = 'PJ' or (cnpj is null and representante_nome is null and representante_cpf is null))
);
create unique index clientes_people_uk on public.clientes (resource_name_people) where resource_name_people is not null;
create index clientes_cpf_idx on public.clientes (cpf) where cpf is not null;
create index clientes_cnpj_idx on public.clientes (cnpj) where cnpj is not null;
create index clientes_origem_idx on public.clientes (origem_id);
create index clientes_indicado_por_idx on public.clientes (indicado_por_id);
create index clientes_criado_em_idx on public.clientes (criado_em);

-- ===== CONTRATOS =====
create sequence public.contratos_numero_seq;  -- número sequencial, nunca reaproveitado
create table public.contratos (
  id uuid primary key default gen_random_uuid(),
  numero int not null default nextval('public.contratos_numero_seq'),
  versao int not null default 1 check (versao > 0),
  modelo_versao int references public.modelos_contrato(versao) on delete restrict,
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  status public.status_contrato not null default 'RASCUNHO',
  tipo_ensaio public.tipo_ensaio not null,
  -- cópia do serviço no momento do contrato (ajustável só neste contrato)
  servico_id uuid references public.servicos(id) on delete restrict,
  servico_nome text,
  servico_descricao text,
  valor_servico_centavos bigint check (valor_servico_centavos >= 0),
  -- dados do evento
  data_evento date,
  horario_evento text,
  dpp date,                        -- Parto: data provável do parto
  local_tipo public.local_tipo,
  local_endereco text,
  -- financeiro (centavos)
  valor_total_centavos bigint not null default 0 check (valor_total_centavos >= 0),
  valor_sinal_centavos bigint not null default 0 check (valor_sinal_centavos >= 0),
  valor_saldo_centavos bigint generated always as (valor_total_centavos - valor_sinal_centavos) stored,
  forma_pagamento public.forma_pagamento,
  num_parcelas int check (num_parcelas > 0),
  autorizacao_imagem public.autorizacao_imagem,   -- obrigatório, sem padrão (exigido fora do rascunho)
  dados_json jsonb not null default '{}'::jsonb,  -- demais variáveis do contrato
  -- arquivos e integrações
  doc_ref text,
  pdf_enviado_ref text,
  pdf_assinado_ref text,
  pasta_ref text,
  hash_sha256 text check (hash_sha256 is null or hash_sha256 ~ '^[0-9a-f]{64}$'),
  calendar_event_id text,
  token_hash text unique,
  token_expira_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  enviado_em timestamptz,
  assinado_em timestamptz,
  constraint contratos_numero_versao_uk unique (numero, versao),
  constraint contratos_sinal_le_total check (valor_sinal_centavos <= valor_total_centavos),
  constraint contratos_parcelas_so_cartao check (num_parcelas is null or forma_pagamento = 'Cartão de Crédito'),
  constraint contratos_envio_exige_dados check (
    status in ('RASCUNHO','CANCELADO')
    or (autorizacao_imagem is not null and modelo_versao is not null and hash_sha256 is not null and enviado_em is not null)
  ),
  constraint contratos_assinado_exige_data check (status <> 'ASSINADO' or assinado_em is not null)
);
alter sequence public.contratos_numero_seq owned by public.contratos.numero;
create index contratos_cliente_idx on public.contratos (cliente_id);
create index contratos_servico_idx on public.contratos (servico_id);
create index contratos_modelo_idx on public.contratos (modelo_versao);
create index contratos_status_idx on public.contratos (status);
create index contratos_data_evento_idx on public.contratos (data_evento);
create index contratos_numero_desc_idx on public.contratos (numero desc);

-- ===== EVENTOS (Agenda) =====
create sequence public.eventos_numero_seq;
create table public.eventos (
  id uuid primary key default gen_random_uuid(),
  numero int not null unique default nextval('public.eventos_numero_seq'),
  calendar_event_id text unique,
  contrato_id uuid references public.contratos(id) on delete set null,
  titulo text not null,
  data_inicio timestamptz not null,
  pasta_ref text,
  criado_em timestamptz not null default now()
);
alter sequence public.eventos_numero_seq owned by public.eventos.numero;
create index eventos_contrato_idx on public.eventos (contrato_id);
create index eventos_data_inicio_idx on public.eventos (data_inicio);

-- ===== ANEXOS (contrato ou evento; até 10 MB) =====
create table public.anexos (
  id uuid primary key default gen_random_uuid(),
  contrato_id uuid references public.contratos(id) on delete cascade,
  evento_id uuid references public.eventos(id) on delete cascade,
  nome text not null,
  arquivo_ref text not null,
  mime_type text,
  tamanho_bytes bigint not null check (tamanho_bytes > 0 and tamanho_bytes <= 10485760),
  criado_em timestamptz not null default now(),
  removido_em timestamptz,
  constraint anexos_um_dono check (num_nonnulls(contrato_id, evento_id) = 1)
);
create index anexos_contrato_idx on public.anexos (contrato_id);
create index anexos_evento_idx on public.anexos (evento_id);

-- ===== AUDITORIA (somente inclusão) =====
create table public.auditoria (
  id uuid primary key default gen_random_uuid(),
  contrato_id uuid references public.contratos(id) on delete restrict,
  evento text not null,
  data_hora timestamptz not null default now(),  -- BRT = data_hora at time zone 'America/Sao_Paulo'
  user_agent text,
  detalhes jsonb not null default '{}'::jsonb
);
create index auditoria_contrato_idx on public.auditoria (contrato_id, data_hora);

-- ===== OTP (só o servidor acessa) =====
create table public.otp (
  contrato_id uuid primary key references public.contratos(id) on delete cascade,
  codigo_hash text not null,
  expira_em timestamptz not null,
  tentativas int not null default 0 check (tentativas between 0 and 5)
);

-- ===== MELHORIAS =====
create table public.melhorias (
  id uuid primary key default gen_random_uuid(),
  data_hora timestamptz not null default now(),
  area public.area_melhoria not null,
  tipo public.tipo_melhoria not null,
  texto text,
  audio_ref text,
  duracao_seg int check (duracao_seg between 0 and 180),
  status public.status_melhoria not null default 'NOVA',
  resposta_desenvolvedor text,
  constraint melhorias_tipo_coerente check (
    (tipo = 'TEXTO' and texto is not null and audio_ref is null)
    or (tipo = 'AUDIO' and audio_ref is not null)
    or (tipo = 'TEXTO+AUDIO' and texto is not null and audio_ref is not null)
  )
);
create index melhorias_area_idx on public.melhorias (area, data_hora desc);

-- ===== Triggers de atualizado_em =====
create trigger trg_configuracoes_upd before update on public.configuracoes for each row execute function private.set_atualizado_em();
create trigger trg_servicos_upd before update on public.servicos for each row execute function private.set_atualizado_em();
create trigger trg_indicadoras_upd before update on public.indicadoras for each row execute function private.set_atualizado_em();
create trigger trg_clientes_upd before update on public.clientes for each row execute function private.set_atualizado_em();
create trigger trg_contratos_upd before update on public.contratos for each row execute function private.set_atualizado_em();
