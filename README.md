# Parrilla 170 — Sistema de Chamada de Pedidos v1.0

Sistema web com duas telas:

- `/admin` — painel do notebook para cadastrar, chamar, chamar novamente e marcar como entregue.
- `/tv` — painel público em tela cheia com pedido atual, últimos chamados e já entregues.

## 1. Criar o Supabase

1. Crie um projeto no Supabase.
2. Abra **SQL Editor**.
3. Cole e execute todo o conteúdo de `supabase.sql`.
4. Em **Project Settings > API**, copie:
   - Project URL
   - anon / public key

> A política SQL deste v1.0 é propositalmente simples para protótipo/local. Para uso público em produção, recomenda-se adicionar autenticação ao `/admin` e restringir writes.

## 2. Rodar localmente

```bash
npm install
cp .env.example .env.local
```

Preencha `.env.local`:

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxxx
```

Depois:

```bash
npm run dev
```

## 3. Subir no GitHub + Vercel

1. Crie um repositório no GitHub e envie todos os arquivos desta pasta.
2. Importe o repositório na Vercel.
3. Em **Settings > Environment Variables**, adicione:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Faça o deploy.

As URLs serão:

- `https://seu-dominio.vercel.app/admin`
- `https://seu-dominio.vercel.app/tv`

## Como usar

1. Abra `/tv` na TV.
2. Clique uma vez em **ATIVAR SOM DA TV** (exigência dos navegadores para permitir áudio).
3. Coloque a TV em tela cheia.
4. Abra `/admin` no notebook.
5. Digite o número do pedido (000–999) e clique **Adicionar**.
6. Quando estiver pronto, clique **Chamar**.
7. A TV mostra o número e toca o aviso.
8. Use **Chamar novamente** se necessário.
9. Após retirada, clique **Entregue**.

## Modo demonstração

Se as variáveis do Supabase não estiverem configuradas, o sistema funciona localmente no navegador usando `localStorage`. Neste modo, `/admin` e `/tv` em aparelhos diferentes **não sincronizam**.
