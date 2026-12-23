# Projeto Tia Nena · Contratos digitais

Sistema para montar contratos de serviço e colher a assinatura da cliente pelo celular.

- **Painel** (só a dona acessa): cadastra clientes e serviços, monta o contrato e envia para assinatura.
- **Página de assinatura** (pública): a cliente abre o link, confere nome e CPF, recebe um código de 6 dígitos por e-mail e assina com o dedo na tela.
- Ao final, o sistema gera o PDF assinado, com uma página de assinatura e o registro de data, hora e IP.

---

## Situação atual (23/12/2026)

Tudo já está configurado no Supabase, projeto **Projeto Tia Nena** (`wydfsplvsxzixnywrmiv`):

| Item | Situação |
|---|---|
| Banco de dados (10 migrations) | ✅ Aplicado |
| Conta da dona | ✅ Criada e liberada |
| Função de assinatura | ✅ Publicada |
| Envio do código por e-mail (Gmail) | ✅ Configurado |
| Dados da contratada (nome, CPF/CNPJ, cidade) | ✅ Preenchidos |

Falta só **testar o fluxo completo** (passo a passo abaixo).

---

## Como testar

### O que você precisa

- [Node.js](https://nodejs.org) versão 22 ou mais nova.
- [Git](https://git-scm.com).
- O e-mail e a senha da conta da dona (combine com quem administra o projeto; a senha não fica no GitHub).

### 1. Baixar e rodar no computador

```bash
git clone https://github.com/OxigenioSolucoes/Projeto-Tia-nena.git
cd Projeto-Tia-nena/web
cp .env.example .env        # no Windows (PowerShell): copy .env.example .env
npm install
npm run dev -- --host
```

O terminal mostra dois endereços, por exemplo:

```
Local:   http://localhost:5173/
Network: http://192.168.0.4:5173/
```

> **Abra o painel pelo endereço `Network`** (o que começa com `192.168…`), não pelo `localhost`.
> O link de assinatura é montado com o endereço em que o painel está aberto. Um link gerado em `localhost` não abre no celular.

O `.env` já vem com o endereço do banco e a chave pública. Não precisa mudar nada.

O teste usa o **banco de verdade**: o que for criado fica gravado. Use dados de teste e apague depois.

### 2. Roteiro do teste

1. Entre com o e-mail e a senha da dona.
2. **Clientes → Novo**: cadastre uma cliente de teste com **o seu próprio e-mail** (é para lá que vai o código).
3. **Serviços**: confira se há pelo menos um serviço cadastrado.
4. **Contratos → Novo contrato**: siga o assistente de 4 passos.
5. No contrato, clique em **Enviar para assinatura**.
6. Compartilhe o link pelo WhatsApp ou copie e abra no celular (o celular precisa estar no mesmo Wi-Fi do computador).
7. No celular: confira os dados, peça o código, digite o código que chegou no e-mail e assine na tela.
8. Volte ao painel: o contrato deve aparecer como **ASSINADO**, com o PDF assinado disponível.

### O que conferir no teste

- O código chega no e-mail em até 1 minuto (veja também a caixa de spam).
- O código vale **10 minutos** e aceita **5 tentativas**.
- O PDF assinado tem a página final com a assinatura, a data e a hora.
- Um link já usado não deixa assinar de novo.

---

## Problemas comuns

| O que aparece | O que fazer |
|---|---|
| "E-mail ou senha incorretos." | Confira a senha com quem administra o projeto. Para definir uma nova, veja [Trocar a senha da dona](#trocar-a-senha-da-dona). |
| "Conta sem acesso" | O login funcionou, mas essa conta não é a dona. Veja [Conta dona](#2-conta-dona). |
| O celular não abre o endereço `192.168…` | Celular e computador precisam estar no mesmo Wi-Fi. Libere o Node.js no Firewall do Windows quando ele perguntar. |
| O link de assinatura começa com `localhost` | O painel foi aberto pelo `localhost`. Abra pelo endereço `Network` e gere o link de novo. |
| O código não chega | Veja o spam. Se não estiver lá, olhe em Supabase → Edge Functions → `assinatura` → Logs. |
| O painel não abre depois de alguns dias sem uso | No plano grátis o Supabase pausa o projeto após cerca de 7 dias parado. Reative em supabase.com → projeto → **Restore**. |

### Trocar a senha da dona

No Supabase, abra **SQL Editor**, troque `NovaSenha123` pela senha desejada e clique em **Run**:

```sql
update auth.users
set encrypted_password = extensions.crypt('NovaSenha123', extensions.gen_salt('bf')),
    updated_at = now()
where email = 'email-da-dona@exemplo.com';
```

Não use o "Send password recovery" do painel do Supabase: o app não tem tela de troca de senha.

---

## Publicar na internet (uso real)

O site é estático e pode ficar de graça no **Cloudflare Pages**. Banco, login, arquivos e e-mail ficam no plano grátis do Supabase.

```bash
cd web
npm run build
npx wrangler login
npx wrangler pages deploy dist --project-name tia-nena
```

O comando mostra o endereço final (`https://tia-nena.pages.dev` ou parecido). Use o painel **sempre por esse endereço**: é ele que vai nos links enviados às clientes.

Cuidados do plano grátis:

- **Pausa por inatividade:** veja a tabela de problemas acima.
- **Sem backup automático:** baixe os PDFs assinados e guarde uma cópia.

---

## Montar do zero em outro projeto Supabase

Só é necessário para criar uma cópia nova. O projeto atual já está pronto.

Os comandos usam `npx supabase`, que não exige instalação.

### 1. Banco

```bash
npx supabase login
npx supabase link --project-ref <ref-do-projeto>
npx supabase db push
```

Os dados da contratada vêm como `<preencher>`: preencha em **Mais → Modelo** depois do primeiro login.

### 2. Conta dona

O acesso é de uma única pessoa. Crie o usuário em **Authentication → Users → Add user** (e-mail e senha) e rode no SQL Editor:

```sql
select private.definir_dono('email-da-dona@exemplo.com');
```

Sem isso o login funciona, mas o painel mostra "Conta sem acesso".

### 3. Função de assinatura e e-mail

```bash
npx supabase functions deploy assinatura --no-verify-jwt
npx supabase secrets set GMAIL_USER=conta@gmail.com GMAIL_APP_PASSWORD=<senha de app de 16 letras>
```

- A senha de app é criada em myaccount.google.com/apppasswords e exige verificação em duas etapas na conta Google.
- O envio usa Gmail SMTP na porta 465 (as portas 25 e 587 são bloqueadas nas Edge Functions).
- **Sem os dois secrets a função roda em modo simulado:** o código sai só no log da função. Use isso apenas para teste.
- Para rodar a função no computador: copie `supabase/functions/.env.example` para `supabase/functions/.env` (ignorado pelo git).

### 4. Front

No `web/.env`, coloque a URL e a chave publicável do projeto novo (Supabase → Project Settings → API).

---

## Para quem desenvolve

| Pasta | Conteúdo |
|---|---|
| `web/` | Front React 19 + Vite (painel e página pública `#/assinar/<token>`) |
| `supabase/migrations/` | Schema Postgres, RLS, permissões, bucket `contratos`, modelo de contrato v4 |
| `supabase/functions/assinatura/` | Edge Function pública da assinatura (`abrir`, `enviar_codigo`, `assinar`) |

```bash
cd web
npm test        # testes (vitest)
npm run build   # gera web/dist
```

Como a assinatura funciona por dentro:

1. **Enviar para assinatura** congela o texto, gera o PDF em `contratos/<id>/v<versao>/enviado.pdf` e grava o SHA-256.
2. A função confere o hash do PDF antes de assinar, gera `assinado.pdf` com a página de assinatura e a trilha de auditoria e marca o contrato como **ASSINADO**.

Segurança: o `.env` do front só leva valores públicos. O acesso aos dados é controlado por RLS e liberado apenas para a conta dona. Nunca coloque no front a `service_role` / `sb_secret_*`, a senha do banco ou a senha de app do Gmail.

## Limitações conhecidas

- A assinatura é eletrônica simples (Lei 14.063/2020, art. 4º, I). Não é assinatura com certificado ICP-Brasil; confirme se ela serve para o seu caso.
- O PDF usa as fontes padrão Helvetica: emojis e alguns caracteres especiais são removidos.
- Ainda não há controle de parcelas/pagamentos, e o valor da hora extra está como 0 até ser confirmado.
