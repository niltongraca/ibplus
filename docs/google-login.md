# Login com Google

O IBPlus+ suporta entrada na aplicação com uma conta Google, além do login por email/senha. A integração usa **OAuth 2.0 / OpenID Connect com PKCE (S256) e `state`**, sem bibliotecas adicionais.

## 1. Configuração no Google Cloud

1. Criar/abrir um projeto em <https://console.cloud.google.com/apis/credentials>.
2. Configurar o ecrã de consentimento OAuth (OAuth App, domínio verificado se aplicável).
3. Criar credenciais do tipo **ID do cliente OAuth → Aplicação Web**.
4. Em **URI de redirecionamento autorizados**, adicionar exactamente:

   ```
   https://<domínio-da-app>/api/auth/google/callback
   ```

   Em desenvolvimento: `http://localhost:3000/api/auth/google/callback`.
5. Copiar o **Client ID** e o **Client secret** para as variáveis de ambiente abaixo.

## 2. Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Sim | Client ID do cliente OAuth |
| `GOOGLE_CLIENT_SECRET` | Sim | Client secret do cliente OAuth |
| `NEXT_PUBLIC_APP_URL` | Recomendada | URL pública canónica (origem do `redirect_uri` e dos links) |
| `GOOGLE_ALLOWED_DOMAIN` | Não | Restringe o login a um domínio de email (ex.: `ibplus.co.ao`) |

Sem `GOOGLE_CLIENT_ID` **e** `GOOGLE_CLIENT_SECRET`, o botão «Entrar com Google» não aparece na página de login e as rotas devolvem um redirect para `/login?error=google-unavailable`.

> Os ficheiros `.env*` não são versionados. Definir as variáveis também na Vercel (Project → Settings → Environment Variables) antes de fazer deploy.

## 3. Fluxo

1. `GET /api/auth/google` cria `state` e `verifier` aleatórios, guarda-os em cookies temporários `httpOnly` (10 minutos) e redireciona para a Google com `code_challenge_method=S256`.
2. A Google redireciona para `GET /api/auth/google/callback?code=...&state=...`.
3. O callback valida o `state` em tempo constante, troca o `code` pelo token com o `code_verifier`, lê o perfil OpenID e exige `email_verified=true`.
4. Se `GOOGLE_ALLOWED_DOMAIN` estiver definido, o email tem de terminar nesse domínio.
5. O callback procura primeiro uma conta com o `sub` Google já ligado:
   - **Conta ligada** → emite logo `ibplus_session` (JWT HS256, 7 dias), com o plano efetivo da empresa e o cargo de dono quando aplicável.
   - **Email novo** → cria conta local com `googleSub`, empresa própria e password aleatória; emite sessão e, por não ter passado pelo assistente de cadastro, abre directamente `/gestao/configuracao` (salvo `redirect` explícito).
   - **Email já existente sem ligação** → **não** associa nem autentica automaticamente. Guarda o perfil Google num cookie assinado (`ibplus_google_link`, 10 min) e abre `/login?googleLink=1`.
6. Na página de login, o utilizador confirma a senha local. `POST /api/auth/google/link` valida CSRF, compara a senha, grava o `sub` (índice único) e emite a sessão.

## 4. Contas e segurança

- **Conta nova:** é criado um `User` com o nome/avatar do perfil Google, `googleSub`, conta `EMPREENDEDOR`, empresa própria e password aleatória (impossível de usar). É enviado o email de boas-vindas se SMTP estiver configurado. A sessão abre em `/gestao/configuracao`, onde a UI lista os passos em falta (avatar, capa, contacto, descrição, endereço, horários) e o banner global continua a lembrar o progresso.
- **Conta existente com o mesmo email:** a Google prova o email (`email_verified`), mas **isso não basta para associar a conta**. É exigida a senha local existente; só depois essa senha é confirmada é que o `sub` Google é gravado em `User.googleSub` (único) e a sessão é emitida. A password, o plano e os dados existentes nunca são alterados. Se outro `sub` Google já estiver ligado ao mesmo email, o login é recusado com `google-account-conflict`.
- **Depois de ligada:** entrar com a mesma conta Google não pede a senha local — o `sub` é a prova da ligação anterior.
- **`state` + PKCE** impedem que um `code` intercetado ou um pedido forjado autentique o utilizador.
- O cookie de ligação é assinado com `JWT_SECRET`, expira em 10 minutos e é apagado em sucesso/falha; a rota de ligação exige também CSRF double-submit.
- Os cookies temporários do OAuth são apagados em sucesso e em qualquer falha.
- O parâmetro `redirect` só aceita caminhos internos (`/...`), bloqueando open redirects; por omissão vai para `/gestao/dashboard`.

## 5. Resolução de erros

O login redireciona para `/login?error=<codigo>` com mensagem traduzida na UI:

| Código | Significado |
| --- | --- |
| `google-unavailable` | Credenciais não configuradas no servidor |
| `google-denied` | Utilizador cancelou a autorização |
| `google-invalid-state` / `google-invalid-request` | Fluxo inválido ou cookies expirados — repetir o login |
| `google-token-error` | Falha na troca do `code` (verificar Client ID/secret e `redirect_uri`) |
| `google-profile-error` | Falha ao ler o perfil OpenID |
| `google-email-not-verified` | A Google não confirmou o email |
| `google-domain-not-allowed` | Email fora de `GOOGLE_ALLOWED_DOMAIN` |
| `google-account-conflict` | O email já está ligado a outro `sub` Google |
| `google-account-error` | Falha ao criar a conta local |
| `google-auth-error` | Erro inesperado — repetir o login |

O fluxo de ligação não usa `?error=`: o callback abre `/login?googleLink=1` e a própria página mostra o erro se a senha estiver incorrecta ou o cookie expirar.

## 6. Verificação rápida

```bash
curl -s https://<domínio-da-app>/api/auth/google/status
# { "available": true }  quando as credenciais estão configuradas
```

Antes do primeiro deploy com esta versão, aplicar a migração `20261201120000_add_user_google_sub` (`prisma migrate deploy`).

Depois de configurar, confirmar que o botão aparece em `/login`, que um clique abre o consentimento Google e que o callback devolve ao painel com sessão iniciada. Para um email já existente, confirmar que aparece o ecrã «Associar conta Google» e que a sessão só é criada após a senha correcta.
