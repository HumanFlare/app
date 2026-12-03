# Humanflare

Verificação de humanos por comportamento (mouse, tempo, toque), com desafio de imagens para casos suspeitos, painel para empresas e backup criptografado em chunks.

## Rodar
    npm install
    cp .env.example .env.local   # opcional em desenvolvimento
    npm run dev

Em desenvolvimento nada é obrigatório: contas e estatísticas ficam em `.data/` (ignorado pelo git).

## Produção (ex.: Vercel)
Defina no painel da hospedagem (nunca no git): `HUMANFLARE_SECRET` (`openssl rand -base64 64`), `UPSTASH_REDIS_REST_URL/TOKEN` (banco de contas), `GITHUB_DATA_REPO/TOKEN` (repositório **privado** para os chunks). Google é opcional: preencha `GOOGLE_CLIENT_ID/SECRET/REDIRECT_URI` e o botão aparece; sem isso o login é só e-mail e senha.

## Segurança
- Decisão no servidor; tokens AES-256-GCM, 2 min, uso único. Chaves derivadas por HMAC do `HUMANFLARE_SECRET`.
- Senhas: scrypt + sal por conta + pimenta do .env. E-mails: ids por HMAC e conteúdo cifrado. Chaves secretas dos sites: só SHA-256.
- Dashboard salvo em `.chunk` cifrados com nomes opacos. Cadastro e login exigem passar pelo próprio Humanflare.
- Código do navegador nunca é secreto: chunks pequenos e sem source maps só dificultam a leitura.
- Limite de requisições e uso único dos tokens estão em memória; em serverless com várias instâncias, mova para o Redis.

## Integração
O painel gera o código pronto em HTML, JavaScript, TypeScript e C++ com a chave do seu site.
