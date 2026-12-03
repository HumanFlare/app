# Humanflare
Verificação de humano por comportamento (mouse, tempo, toque) com desafio de imagens para casos suspeitos.

## Rodar
    npm install && cp .env.example .env.local && npm run dev

## Integrar em um site
Frontend: `<div id="humanflare" data-sitekey="pk_..."></div><script src="https://SEU-DOMINIO/humanflare.js" defer></script>` (cria o campo `humanflare-token`).
Backend: `POST /api/siteverify` com `{ siteKey, secret, token }` → `{ success: boolean }`.

## Segurança
- Decisão 100% no servidor; tokens AES-256-GCM (criptografados e à prova de adulteração), curtos e de uso único.
- Chaves secretas guardadas só como SHA-256; origens permitidas por site; rate limit; cabeçalhos de segurança.
- Chunks pequenos e sem source maps dificultam a leitura, mas código do navegador nunca é secreto: a segurança vem do servidor.
- Rate limit e anti-replay estão em memória: em Vercel/serverless troque por Redis (Upstash).
