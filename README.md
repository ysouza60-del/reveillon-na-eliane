# Réveillon na Eliane

Aplicação web para inscrições, consulta individual e administração das brincadeiras.

## Configuração local
1. Copie `.env.example` para `.env`.
2. Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os dados públicos do projeto Supabase.
3. Execute `npm install` e `npm run dev`.

## Publicação na Vercel
Importe este repositório na Vercel e configure as variáveis:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Use a chave **anon/public** do Supabase. Nunca coloque `service_role` no frontend.

A função `reveillon-api` deve estar publicada no mesmo projeto Supabase.
