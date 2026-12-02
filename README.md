# Amigo do Afeto 💌

App (PWA) para a dinâmica de amigo secreto da turma: cada aluno escreve uma cartinha por dia para o amigo sorteado, pelo app ou no papel, até o professor revelar tudo.

- **Aluno**: entra com CPF + CPF, vê a trilha de dias, a ofensiva 🔥, escreve cartinhas com figurinhas, presentinhos bobos, desenho, foto, vídeo e áudio, e usa até 2 **Coringas** para qualquer colega. Depois de enviar, não vê mais o que escreveu. Pode recuperar dias perdidos até a revelação.
- **Professor** (`/admin`): datas, folgas, sorteio com restrições, quem escreveu em cada dia, registro de cartinhas de papel (com foto), moderação, avisos por notificação, telão da revelação e cartaz com QR code.
- **Lembretes**: 3 notificações por dia de aula (horários editáveis), só para quem ainda não escreveu. Fim de semana é bônus, nunca obrigatório.

Stack: Next.js 16 (App Router) · React 19 · Tailwind 4 · PostgreSQL + Drizzle · Web Push · ffmpeg · Docker/Dokku.

---

## Rodar no computador (desenvolvimento)

Precisa de Node 22 e PostgreSQL.

```bash
npm install
cp .env.example .env.local     # e preencha os valores
npx web-push generate-vapid-keys   # cole as chaves no .env.local
npm run dev
```

As tabelas são criadas sozinhas quando o servidor sobe (pasta `drizzle/`).
Sem ffmpeg instalado, vídeos e áudios ficam no formato original (no servidor o Docker já traz o ffmpeg).

Comandos úteis: `npm test` (regras do jogo), `npm run typecheck`, `npm run lint`, `npm run build`, `node scripts/gen-icons.mjs` (refaz os ícones).

---

## Colocar no ar com Dokku

Exemplo com o app chamado `amigo-do-afeto` e o domínio `cartinha.example.com`.
Antes de tudo, crie no DNS um registro **A** de `cartinha.example.com` apontando para o IP da VPS.

### 1. No servidor (uma vez só)

```bash
dokku apps:create amigo-do-afeto

# Banco de dados (instale o plugin se ainda não tiver)
sudo dokku plugin:install https://github.com/dokku/dokku-postgres.git postgres
dokku postgres:create amigo-do-afeto-db
dokku postgres:link amigo-do-afeto-db amigo-do-afeto        # cria o DATABASE_URL sozinho

# Pasta permanente para fotos, vídeos e áudios
dokku storage:ensure-directory amigo-do-afeto
sudo chown -R 1000:1000 /var/lib/dokku/data/storage/amigo-do-afeto
dokku storage:mount amigo-do-afeto /var/lib/dokku/data/storage/amigo-do-afeto:/app/storage

# Domínio e limites de upload (vídeos de até 95 MB — o Cloudflare grátis barra acima de 100 MB)
dokku domains:set amigo-do-afeto cartinha.example.com
dokku nginx:set amigo-do-afeto client-max-body-size 210m
dokku nginx:set amigo-do-afeto proxy-read-timeout 300s
```

### 2. Segredos

Gere as chaves no seu computador:

```bash
npx web-push generate-vapid-keys   # chave pública e privada das notificações
openssl rand -hex 32               # use como CPF_PEPPER
openssl rand -base64 18            # use como ADMIN_PASSWORD
```

E configure no servidor:

```bash
dokku config:set --no-restart amigo-do-afeto \
  CPF_PEPPER=... \
  ADMIN_USER=professor \
  ADMIN_PASSWORD=... \
  VAPID_PUBLIC_KEY=... \
  VAPID_PRIVATE_KEY=... \
  VAPID_SUBJECT=mailto:seu-email@exemplo.com \
  APP_URL=https://cartinha.example.com \
  TZ=America/Fortaleza
```

> ⚠️ **Nunca troque o `CPF_PEPPER` depois de importar os alunos** — os logins param de funcionar (aí é só importar a lista de novo).

### 3. Enviar o código

Na pasta do projeto, no seu computador:

```bash
git init
git add .
git commit -m "Amigo do Afeto"
git branch -M main
git remote add dokku dokku@IP-DA-VPS:amigo-do-afeto
git push dokku main
```

O Dokku usa o `Dockerfile` e só troca para a versão nova depois que `/api/health` responder (ver `app.json`).
A lista de alunos (`dados/`) e o `.env.local` **não** vão para o servidor (estão no `.gitignore`).

### 4. HTTPS

```bash
sudo dokku plugin:install https://github.com/dokku/dokku-letsencrypt.git
dokku letsencrypt:set amigo-do-afeto email seu-email@exemplo.com
dokku letsencrypt:enable amigo-do-afeto
dokku letsencrypt:cron-job --add
```

HTTPS é obrigatório para instalar o app e receber notificações.

### 5. Backup (antes e depois da revelação)

```bash
dokku postgres:export amigo-do-afeto-db > afeto-banco.dump
sudo tar czf afeto-arquivos.tgz -C /var/lib/dokku/data/storage amigo-do-afeto
```

Rode o app com **um** processo web (o padrão). Os lembretes e a conversão de vídeos rodam dentro dele.

---

## Passo a passo do professor

1. Entre em **`/admin/entrar`** com `ADMIN_USER` e `ADMIN_PASSWORD`.
2. **Alunos** → cole a lista (`NOME;CPF` ou `NOME 000.000.000-00`, um por linha) e importe.
3. **Brincadeira** → acerte as datas (início e fim), folgas e horários dos lembretes.
4. Se quiser, cadastre restrições (ex.: irmãos não se tiram) e clique em **Sortear**. Dá para sortear de novo enquanto ninguém escreveu.
5. **Cartaz QR** → imprima e cole na sala. Ajude a turma a instalar o app e tocar em **Ativar lembretes** (a aba **Avisos** mostra quem ainda não ativou).
6. Clique em **Começar a brincadeira**.
7. Todo dia: aba **Hoje** mostra quem escreveu; **Papel** registra as cartinhas entregues à mão; **Cartinhas** permite esconder alguma que fuja do clima.
8. Quando quiser (pode ser antes da data final): **Revelar** em Brincadeira e use o **Telão** no projetor.

### Bom saber

- No **iPhone**, notificação só funciona com iOS 16.4+ e com o app adicionado à Tela de Início pelo Safari.
- As notificações nunca mostram o nome do amigo (a tela de bloqueio pode ser vista por outros).
- O aluno pode trocar a senha no Perfil. Se esquecer, em **Alunos** você volta a senha para o CPF.
- **Ofensiva**: +1 por dia de aula escrito no dia. Recuperar um dia atrasado conta a cartinha, mas zera a ofensiva — a não ser que o aluno tenha um **escudo** 🛡️ (ganha 1 a cada 3 dias seguidos).

Figurinhas do Afetinho: desenho original em SVG (`src/components/sticker.tsx`).
Presentes e reações 3D: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (Microsoft, licença MIT — ver `public/emoji/LICENSE-fluentui-emoji.txt`).
