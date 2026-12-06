# Projeto-Tia-nena

Solução de contratos digitais (MVP): painel React para a contratada montar e enviar contratos, e página pública onde a cliente assina pelo celular (link público + código por e-mail + assinatura na tela).

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `web/` | Front React 19 + Vite (painel e página pública `#/assinar/<token>`) |
| `supabase/migrations/` | Schema Postgres, RLS, bucket `contratos`, modelo v4 |
| `supabase/functions/assinatura/` | Edge Function pública da assinatura (`abrir`, `enviar_codigo`, `assinar`) |
| `docs/superpowers/` | Spec e plano do MVP |

## 1. Banco (Supabase)

As migrations já estão aplicadas no projeto `wydfsplvsxzixnywrmiv`. Em um projeto novo:

```bash
supabase link --project-ref <ref>
supabase db push
```

A migration 05 traz os dados da contratada como `<preencher>`: preencha pela tela **Mais → Modelo** depois do primeiro login.

## 2. Conta dona (obrigatório)

O acesso é de uma única pessoa. Crie o usuário em **Authentication → Users → Add user** (e-mail + senha) e rode no SQL Editor:

```sql
select private.definir_dono('email-da-dona@exemplo.com');
```

Sem isso, o login funciona mas o painel mostra "Conta sem acesso".

## 3. Edge Function e e-mail

```bash
supabase functions deploy assinatura --no-verify-jwt
supabase secrets set GMAIL_USER=conta@gmail.com GMAIL_APP_PASSWORD=<senha de app de 16 letras>
```

- Envio por Gmail SMTP porta 465 (as portas 25 e 587 são bloqueadas nas Edge Functions).
- A senha de app exige verificação em duas etapas na conta Google.
- Para rodar a função localmente: copie `supabase/functions/.env.example` para `supabase/functions/.env` (ignorado pelo git).
- **Sem os dois secrets a função roda em modo simulado**: o código de 6 dígitos sai só no log da função (Edge Functions → assinatura → Logs). Use isso apenas para teste.

## 4. Front

```bash
cd web
cp .env.example .env   # já vem com a URL e a chave publicável (valores públicos)
npm install
npm run dev            # desenvolvimento
npm test               # testes (vitest)
npm run build          # gera web/dist
```

`web/dist` é estático (`base: './'`): publique em qualquer hospedagem (Hostinger, Netlify, Vercel, GitHub Pages). O link de assinatura usa a URL onde o painel está aberto, então publique o painel no mesmo endereço que a cliente vai acessar.

## Fluxo

1. Cadastrar cliente e serviço → **Novo contrato** (assistente em 4 passos).
2. **Enviar para assinatura**: congela o texto, gera o PDF em `contratos/<id>/v<versao>/enviado.pdf` e grava o SHA-256.
3. Compartilhar o link (WhatsApp, e-mail ou copiar).
4. A cliente abre o link, confere nome/CPF, recebe o código por e-mail (10 min, 5 tentativas) e assina na tela.
5. A função confere o hash do PDF, gera `assinado.pdf` com página de assinatura e trilha de auditoria e marca o contrato como **ASSINADO**.

## Limitações conhecidas

- A assinatura é eletrônica simples (Lei 14.063/2020, art. 4º, I). Não é assinatura com certificado ICP-Brasil (confirmar a adequação ao caso na fonte oficial).
- O PDF usa as fontes padrão Helvetica (WinAnsi); emojis e caracteres fora desse conjunto são removidos.
- Não há tabela de parcelas/pagamentos e o valor da hora extra está como 0 até confirmação.
