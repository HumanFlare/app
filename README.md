# Humanflare

Verificação de humanos por comportamento (mouse, tempo, toque), com desafio de imagens para casos suspeitos, painel para empresas, login hospedado e backup criptografado em chunks.

## Rodar
    npm install
    npm run dev          # em desenvolvimento nada é obrigatório: dados em .data/ (ignorado pelo git)

## Testes
    npm test    # tests/e2e.ts: rotas chamadas direto, em modo local e com o Supabase simulado (+100 verificações)

## Colocar no ar (ex.: Vercel)
1. **Supabase**: crie um projeto, rode `supabase/schema.sql` no SQL Editor e copie `SUPABASE_URL` e a chave **service_role**.
2. **Variáveis de ambiente** (veja `.env.example`): `HUMANFLARE_SECRET` (`openssl rand -base64 64`), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PING_EMAIL`, `PING_PASSWORD`, `GITHUB_DATA_REPO/TOKEN` (repositório **privado**).
3. **CDN**: envie a pasta `cdn-assets/humanflare/assets/` (inclui `tiles/` e `favicon.ico`) para `cdn.files.joaoricardo.space/humanflare/assets/`. Todos os ícones e SVGs saem de lá.
4. **Ping diário**: em *Settings > Secrets* do GitHub crie `HUMANFLARE_URL`, `PING_EMAIL` e `PING_PASSWORD`. O workflow `.github/workflows/ping.yml` faz login na conta de ping todo dia e grava no banco. Rode-o uma vez em *Actions > ping-database > Run workflow* para criar a conta.
5. Abra `/api/health`: ele mostra o que ainda falta configurar (sem revelar valores).

Se `/api/challenge` devolver 503, falta `HUMANFLARE_SECRET` no servidor.

## Módulos
Verificação humana, escudo ao entrar no site, login hospedado, domínios verificados por TXT, CDN (regras de cache, URLs assinadas, limpeza), WAF de base, ping diário. Limites e pendências: veja o documento de planejamento.

## O que o Humanflare faz
- **Widget** (`/humanflare.js` ou `<Humanflare />`): lê o comportamento e o servidor decide: passa, pede imagens ou bloqueia. Sensibilidade por site: relaxado, equilibrado ou estrito.
- **Painel** (`/dashboard`): sites, chaves, aparência com pré-visualização, gráficos, saúde da integração, código em HTML/JS/TS/C++.
- **Login Humanflare** (`/login/<chave-do-site>`): e-mail e senha com hash; Google só se o cliente informar Client ID e Secret. O site recebe `?code=` e troca por `{ id, email }` em `POST /api/login/exchange`.
- **Ping** (`/ping`): a única página da conta de ping; o cookie dela só abre `/api/ping`.

## Segurança
- Decisão no servidor; tokens AES-256-GCM, 2 min, uso único, com controle de repetição no banco (vale com várias instâncias).
- **Hash** onde não precisa voltar: senhas (scrypt + sal + pimenta do .env), chaves secretas dos sites, ids de contas, **todas as chaves do banco** (HMAC) e IPs do limite de requisições.
- **Criptografia reversível** só onde é preciso ler de volta: e-mails, configurações e o Client Secret do Google (AES-256-GCM). Hash não consegue ser desfeito, então não serve para isso.
- RLS ligado no Supabase sem políticas: só o backend (service_role) acessa.
- Código do navegador nunca é secreto: chunks pequenos e sem source maps só dificultam a leitura.
