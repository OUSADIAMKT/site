# Migração da Creators (Comunidade): Vercel para a VPS

Fase 1: o app sai da Vercel e roda na VPS. **O banco continua no Supabase.**
Sem senhas nem chaves neste arquivo.

## Situação atual (lida da Vercel em 03/12/2026)

- Projeto Vercel `comunidade` (Next.js, Node 26.x), domínio
  `comunidade.ousadiamarketing.com.br` (CNAME para a Vercel).
- Variáveis de ambiente (só 3, todas `NEXT_PUBLIC_*`, valores ocultos):
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  `NEXT_PUBLIC_SITE_URL`. Não há chave secreta no servidor.
- Código no PC do administrador: `D:\CLAUDE\creators`.
- O app **não é estático**: Next 16 com `cacheComponents`. Precisa de Node na VPS.
- Há outro projeto na Vercel (`missoes-ousadia`). Fora do escopo.

## Desenho na VPS

| Peça | Valor |
|---|---|
| Pasta do app | `/var/www/creators` |
| Usuário | `creators` (sem root, sem login) |
| Serviço | `creators.service` (systemd), `next start` em `127.0.0.1:3001` |
| Proxy | Caddy, bloco novo no `Caddyfile` |
| Teste | `comunidade-teste.ousadiamarketing.com.br` (registro `A` para `189.24.18.136`) |

As três variáveis são gravadas **no build**. Qualquer mudança nelas exige novo build.

## Roteiro

### 0. Antes de mexer
1. Tirar um **snapshot novo** da VPS no hPanel (Snapshots e Backups).
2. Anotar o valor atual do CNAME de `comunidade` no Registro.br (para voltar atrás).
3. Baixar o TTL desse registro para o mínimo permitido, 24 h antes da virada.
4. Reunir os valores das 3 variáveis (painel do Supabase, Project Settings > API;
   ou o `.env.local` do PC). **Não colar em chat.**

### 1. Preparar a VPS (como root)
A VPS já tem Node 22.22.1 (a Vercel usa 26.x). O Next 16 roda em Node 22; se o
build ou o `next start` reclamar da versão, instalar a 26. Conferir `npm -v`.

```bash
useradd --system --create-home --home-dir /var/www/creators --shell /usr/sbin/nologin creators
install -d -o creators -g creators /var/www/creators
```

### 2. Enviar o código (do PC, PowerShell)
Sem `node_modules`, `.next` nem `.env.local`:

```bash
scp -r src public supabase package.json package-lock.json next.config.ts tsconfig.json components.json eslint.config.mjs next-env.d.ts root@189.24.18.136:/var/www/creators/
```

Depois, na VPS, ajustar o dono: `chown -R creators:creators /var/www/creators`.

### 3. Variáveis e build (na VPS)
Criar `/var/www/creators/.env.production` (dono `creators`, modo `600`) com as 3
variáveis. Para o teste, `NEXT_PUBLIC_SITE_URL=https://comunidade-teste.ousadiamarketing.com.br`.

```bash
sudo -u creators bash -c 'cd /var/www/creators && npm ci && npm run build'
```

O build com 1 CPU pode demorar e usar bastante memória (há 2 GB de swap).

### 4. Serviço systemd
`/etc/systemd/system/creators.service`:

```ini
[Unit]
Description=Creators da Amazonia (Next.js)
After=network.target

[Service]
User=creators
WorkingDirectory=/var/www/creators
Environment=NODE_ENV=production
ExecStart=/usr/bin/env npx next start -H 127.0.0.1 -p 3001
Restart=on-failure
RestartSec=5
MemoryMax=1500M

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload && systemctl enable --now creators && systemctl status creators --no-pager
```

### 5. Caddy
Acrescentar ao `docs/Caddyfile` e aplicar (procedimento do
[`infraestrutura.md`](infraestrutura.md)):

```caddyfile
comunidade-teste.ousadiamarketing.com.br {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3001
}
```

No Registro.br, criar o registro `A` de `comunidade-teste` apontando para
`189.24.18.136`. O Caddy emite o HTTPS sozinho.

### 6. Supabase (painel, Authentication > URL Configuration)
Acrescentar o endereço de teste em **Redirect URLs** (e depois o definitivo).
Sem isso, o login volta com erro.

### 7. Validar no endereço de teste
- Abre a home e carrega estilos e imagens.
- Cadastro, login e logout funcionam. Recuperar senha envia o e-mail.
- Uma página logada e uma ação de escrita (por exemplo, editar o perfil).
- Painel admin abre só para admin.
- `journalctl -u creators -n 50` sem erros.

### 8. Virada
1. Trocar `NEXT_PUBLIC_SITE_URL` no `.env.production` para
   `https://comunidade.ousadiamarketing.com.br` e **rodar o build de novo**.
2. Trocar `comunidade-teste` por `comunidade.ousadiamarketing.com.br` no bloco do Caddy.
3. No Registro.br: **apagar o CNAME** de `comunidade` e criar um `A` para
   `189.24.18.136` (CNAME e A não coexistem no mesmo nome).
4. Conferir `https://comunidade.ousadiamarketing.com.br` e repetir a validação.

### 9. Voltar atrás (se algo der errado)
Apagar o `A` de `comunidade` e recriar o CNAME com o valor anotado no passo 0.
O projeto na Vercel **fica intacto** até a Fase 1 estar estável (sugestão: 7 dias).

### 10. Depois de estável
Remover o domínio e desligar o projeto `comunidade` na Vercel; atualizar
`infraestrutura.md` (tabela, linha da Comunidade) e copiar o `Caddyfile` final
para `docs/Caddyfile`.

## Pontos de atenção
- `ssoProtection` da Vercel não vale para o domínio próprio, então o app já é público.
- Atualizar o app = repetir os passos 2 e 3 e `systemctl restart creators`.
  Vale automatizar depois, num repositório do GitHub para a Creators.
- Se o `next start` acusar versão de Node incompatível, instalar a versão pedida.
