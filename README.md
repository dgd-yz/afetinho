<p align="center">
  <img src="docs/images/capa.webp" alt="Amigo do Afeto: três telas do app no celular, com a trilha de dias, a cartinha sendo escrita e a revelação" width="100%">
</p>

<p align="center"><b>Português</b> · <a href="README.en.md">English</a></p>

# Amigo do Afeto 💌

Um app para professores fazerem um **amigo secreto de cartinhas** com a turma. Cada aluno tira um colega no sorteio e escreve **uma cartinha por dia** para ele, pelo celular ou no papel. Ninguém lê nada antes da hora. No **Dia da Revelação**, cada um abre as cartinhas que recebeu e descobre quem escreveu.

O app funciona no navegador e pode ser instalado no celular (Android e iPhone), sem loja de aplicativos. Você hospeda a sua própria cópia, e os dados da turma ficam só com você.

## Como é para o aluno

| Trilha de dias | Escrever | Figurinhas | Caixinha |
|:---:|:---:|:---:|:---:|
| <img src="docs/images/inicio.webp" alt="Tela inicial com a ofensiva, a meta da turma e a trilha de dias" width="200"> | <img src="docs/images/escrever.webp" alt="Tela de escrever a cartinha em papel post-it com duas figurinhas" width="200"> | <img src="docs/images/figurinhas.webp" alt="Seletor com 24 figurinhas do mascote Afetinho" width="200"> | <img src="docs/images/caixinha.webp" alt="Caixinha com nove cartinhas lacradas" width="200"> |

- **Uma cartinha por dia**, com papel de carta, figurinhas, presentinho virtual, desenho, foto, vídeo e áudio.
- **Ofensiva 🔥**: escrever em dias de aula seguidos aumenta a sequência. Fim de semana é bônus, nunca obrigação.
- **Dias perdidos podem ser recuperados** até a revelação.
- **Cartinhas Coringa 🃏**: algumas extras (2 por padrão) para qualquer colega da turma.
- **Tudo lacrado**: depois de enviar, nem quem escreveu consegue reler.
- **Lembretes** no celular, só para quem ainda não escreveu no dia.

### O Dia da Revelação

| A caixa | As cartinhas | Quem era? |
|:---:|:---:|:---:|
| <img src="docs/images/revelacao-caixa.webp" alt="Presente para abrir com o aviso Chegou o Dia da Revelação" width="200"> | <img src="docs/images/revelacao-cartinha.webp" alt="Uma cartinha aberta com figurinhas e botões de reação" width="200"> | <img src="docs/images/revelacao-quem.webp" alt="Cartão virado mostrando quem escreveu, com confete" width="200"> |

## Como é para o professor

<img src="docs/images/painel-hoje.webp" alt="Painel do professor com quem escreveu hoje, quem falta e o mapa de cartinhas por dia" width="100%">

- **Hoje**: quem já escreveu, quem falta, botão de cutucar e o mapa aluno × dia, com planilha CSV para baixar.
- **Brincadeira**: datas, dias sem aula, horários dos lembretes, sorteio com restrições (ex.: irmãos não se tiram) e revelação.
- **Papel**: registra cartinhas entregues à mão, com foto se quiser. Assim ninguém fica de fora por não ter celular.
- **Cartinhas**: leitura e moderação. Há também um filtro automático de palavrões.
- **Escrever**: uma cartinha sua para cada aluno. Quem não recebeu nada dos colegas aparece primeiro.
- **Telão**: a revelação da turma inteira no projetor, um par por vez.
- **Cartaz QR**: folha A4 para imprimir e colar na sala.

| Telão da revelação | Cartaz para a sala |
|:---:|:---:|
| <img src="docs/images/telao.webp" alt="Telão colorido com o texto Dia da Revelação" width="420"> | <img src="docs/images/painel-cartaz.webp" alt="Cartaz com QR code para os alunos entrarem no app" width="420"> |

> Todas as pessoas, cartinhas e datas das imagens são fictícias.

---

## Antes de usar com a sua turma

O app lida com dados de crianças e adolescentes. Combine com a escola e com as famílias antes de começar.

- **Login por CPF**: o aluno entra com o CPF e, no primeiro acesso, a senha também é o CPF. Quem souber o CPF de um colega consegue entrar como ele, então incentive a troca de senha no Perfil. Há limite de tentativas de login.
- **O CPF não é salvo em texto puro**: o banco guarda um código embaralhado (HMAC) e uma versão mascarada.
- **Você consegue ler todas as cartinhas** no painel. Avise os alunos.
- **A localização (GPS)** é removida das fotos, dos vídeos e dos áudios. Para vídeos e áudios, o servidor precisa ter o `ffmpeg`, que já vem na imagem Docker.
- **Anexos** só abrem para o professor e, depois da revelação, para quem escreveu e quem recebeu.
- **Nunca** coloque a lista de alunos nem o arquivo `.env.local` no Git. As pastas `dados/` e `storage/` já são ignoradas.
- Quando a brincadeira acabar, apague as cartinhas em **Brincadeira → Zona de cuidado**.

---

## Rodar no computador

Você precisa de [Node.js 22](https://nodejs.org) e [PostgreSQL](https://www.postgresql.org) (testado na versão 16), com um banco vazio criado.

```bash
git clone https://github.com/dgd-yz/afetinho.git
cd afetinho
npm install
cp .env.example .env.local
npx web-push generate-vapid-keys
npm run dev
```

Preencha o `.env.local` antes do `npm run dev`, usando as chaves geradas pelo `web-push`. O app abre em `http://localhost:3000`, e as tabelas são criadas sozinhas na primeira vez.

Para experimentar com uma turma de mentira (6 alunos inventados, com o jogo já começado), deixe o app aberto e rode em outro terminal:

```bash
npx tsx --env-file=.env.local scripts/dev-seed.ts --reset
```

> ⚠️ O `--reset` apaga os alunos e as cartinhas do banco local. O script só aceita banco em `localhost`.

| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | Endereço do PostgreSQL |
| `STORAGE_DIR` | Pasta das fotos, vídeos e áudios |
| `CPF_PEPPER` | Segredo usado para embaralhar os CPFs. **Não troque depois de importar os alunos** |
| `ADMIN_USER` e `ADMIN_PASSWORD` | Login do professor |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` | Notificações |
| `APP_URL` | Endereço público do site, usado no cartaz com QR code |

Outros comandos: `npm test`, `npm run typecheck`, `npm run lint` e `npm run build`.

Sem o `ffmpeg` instalado, vídeos e áudios ficam no formato original, inclusive com a localização que o celular gravou. A imagem Docker já traz o `ffmpeg`.

**Outro fuso horário?** O padrão é UTC−3. Troque a constante `TZ` em `src/lib/time.ts`.

---

## Colocar no ar

O app precisa de um servidor que fique ligado (os lembretes rodam dentro dele), de uma pasta permanente para os arquivos e de **HTTPS**, sem o qual o celular não instala o app nem recebe notificações. Rode **um** processo web só.

O projeto traz um `Dockerfile` pronto, que usa a porta 5000. O passo a passo abaixo usa o [Dokku](https://dokku.com), que transforma um servidor simples em hospedagem com `git push`. Troque `amigo-do-afeto` e `cartinha.example.com` pelos seus.

### 1. No servidor, uma vez só

```bash
dokku apps:create amigo-do-afeto

# Banco de dados
sudo dokku plugin:install https://github.com/dokku/dokku-postgres.git postgres
dokku postgres:create amigo-do-afeto-db
dokku postgres:link amigo-do-afeto-db amigo-do-afeto

# Pasta permanente para fotos, vídeos e áudios
dokku storage:ensure-directory amigo-do-afeto
sudo chown -R 1000:1000 /var/lib/dokku/data/storage/amigo-do-afeto
dokku storage:mount amigo-do-afeto /var/lib/dokku/data/storage/amigo-do-afeto:/app/storage

# Domínio e limite de envio (vídeos de até 95 MB)
dokku domains:set amigo-do-afeto cartinha.example.com
dokku nginx:set amigo-do-afeto client-max-body-size 210m
dokku nginx:set amigo-do-afeto proxy-read-timeout 300s
```

O `postgres:link` cria o `DATABASE_URL` sozinho. No seu provedor de domínio, crie um registro **A** apontando para o IP do servidor.

### 2. Segredos

Gere os valores no seu computador:

```bash
npx web-push generate-vapid-keys   # chaves das notificações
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
  VAPID_SUBJECT=mailto:voce@example.com \
  APP_URL=https://cartinha.example.com
```

### 3. Enviar o código

Na pasta do projeto, no seu computador:

```bash
git remote add dokku dokku@IP-DO-SERVIDOR:amigo-do-afeto
git push dokku main
```

### 4. HTTPS, no servidor

```bash
sudo dokku plugin:install https://github.com/dokku/dokku-letsencrypt.git
dokku letsencrypt:set amigo-do-afeto email voce@example.com
dokku letsencrypt:enable amigo-do-afeto
dokku letsencrypt:cron-job --add
```

### 5. Backup

Faça antes e depois da revelação:

```bash
dokku postgres:export amigo-do-afeto-db > banco.dump
sudo tar czf arquivos.tgz -C /var/lib/dokku/data/storage amigo-do-afeto
```

---

## Passo a passo da brincadeira

1. Entre em **`/admin/entrar`** com `ADMIN_USER` e `ADMIN_PASSWORD`.
2. Em **Alunos**, cole a lista, um por linha: `NOME;CPF` ou `NOME 000.000.000-00`.
3. Em **Brincadeira**, acerte as datas, os dias sem aula e os horários dos lembretes.
4. Cadastre restrições, se houver, e faça o **Sorteio**.
5. Imprima o **Cartaz QR**. Ajude a turma a instalar o app e a ativar os lembretes. A aba **Avisos** mostra quem falta.
6. Clique em **Iniciar brincadeira**.
7. Todo dia, olhe a aba **Hoje** e registre em **Papel** as cartinhas entregues à mão.
8. Perto do fim, use **Escrever** para mandar a sua cartinha, principalmente a quem recebeu pouco.
9. No grande dia, clique em **Revelar agora** e abra o **Telão** no projetor.

**Bom saber**

- No iPhone, as notificações exigem iOS 16.4 ou mais novo e o app adicionado à Tela de Início pelo Safari.
- As notificações nunca mostram o nome do amigo sorteado.
- Recuperar um dia atrasado conta a cartinha, mas zera a ofensiva, a não ser que o aluno tenha um **escudo** 🛡️ (ganha um a cada 3 dias seguidos).
- Se um aluno esquecer a senha, o botão **Senha = CPF**, em **Alunos**, volta para a senha inicial.

---

## Tecnologia

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · PostgreSQL com Drizzle · Web Push · ffmpeg · Docker

As regras do jogo (sorteio, ofensiva, dias) ficam em `src/lib/rules.ts`, com testes em `src/lib/rules.test.ts`. Textos, figurinhas, presentinhos e desafios ficam em `src/lib/content.ts`.

## Licença

[MIT](LICENSE). Você pode usar, modificar e distribuir o app, inclusive na sua escola, desde que mantenha o aviso de copyright e a licença.

## Créditos

- Mascote e figurinhas do Afetinho: desenho original em SVG (`src/components/sticker.tsx`).
- Presentes e reações em 3D: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji), da Microsoft, licença MIT (`public/emoji/LICENSE-fluentui-emoji.txt`).
