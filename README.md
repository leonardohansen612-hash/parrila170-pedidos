# Parrilla 170 — Sistema de Chamada de Pedidos v1.2 (Firebase)

Versão com sincronização em tempo real pelo **Firebase Cloud Firestore**.

## Telas

- `/admin` — notebook: adiciona pedido, chama, chama novamente e marca como entregue.
- `/tv` — TV: mostra o pedido atual, últimos chamados, já entregues e toca o aviso.

## O que mudou na v1.2

- Removido Supabase.
- Adicionado Firebase / Cloud Firestore.
- Atualização em tempo real usando `onSnapshot`.
- TV recebe novas chamadas imediatamente, sem polling.
- Mantido modo demonstração se o Firebase ainda não estiver configurado.
- Som da TV exige um clique inicial em **ATIVAR SOM DA TV**, por regra do navegador.

## Variáveis usadas na Vercel

Copie os valores da configuração Web do seu projeto Firebase:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

## Configuração do Firestore

Crie um banco **Cloud Firestore** no Firebase.

Para o primeiro teste, use as regras que estão no arquivo `firestore.rules`.

> Essas regras deixam a coleção `orders` aberta para leitura/escrita. É adequado apenas para a primeira versão/protótipo. Depois podemos proteger o painel administrativo com autenticação ou PIN e fechar as regras.

## Deploy no GitHub + Vercel

1. Suba todo o conteúdo desta pasta no repositório GitHub.
2. Importe/atualize o projeto na Vercel.
3. Cadastre as seis variáveis `VITE_FIREBASE_*` em **Settings > Environment Variables**.
4. Faça um novo deploy.
5. Abra `/tv` na TV e `/admin` no notebook.
6. Na TV, clique uma vez em **ATIVAR SOM DA TV**.
7. No admin, adicione um pedido e clique em **CHAMAR**.

## Teste sem Firebase

Sem as variáveis, o sistema entra em modo demonstração usando `localStorage`. Admin e TV só sincronizam nesse modo se estiverem no mesmo navegador/computador. Para aparelhos diferentes, configure o Firebase.
