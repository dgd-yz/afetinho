<p align="center">
  <img src="docs/images/cover-en.webp" alt="Amigo do Afeto: three phone screens showing the day trail, a letter being written and the reveal" width="100%">
</p>

<p align="center"><a href="README.md">Português</a> · <b>English</b></p>

# Amigo do Afeto 💌

An app for teachers to run a **secret-friend letter game** with their class. Each student draws a classmate and writes them **one kind letter a day**, on a phone or on paper. Nobody reads anything early. On **Reveal Day**, everyone opens the letters they received and finds out who wrote them.

It runs in the browser and can be installed on Android and iPhone without an app store. You host your own copy, so your class data stays with you.

*Amigo do Afeto* means roughly "friend of affection", a play on *amigo secreto*, the Brazilian Secret Santa.

> **Language:** the app itself is in Brazilian Portuguese only, and students sign in with a CPF (the 11-digit Brazilian taxpayer number). To use it elsewhere, you would need to translate the screens and replace the CPF check in `src/lib/rules.ts` and the login in `src/app/actions/auth.ts`.

## What students see

| Day trail | Writing | Stickers | Letter box |
|:---:|:---:|:---:|:---:|
| <img src="docs/images/inicio.webp" alt="Home screen with the streak, the class goal and the day trail" width="200"> | <img src="docs/images/escrever.webp" alt="Writing screen with sticky-note paper and two stickers" width="200"> | <img src="docs/images/figurinhas.webp" alt="Picker with 24 stickers of the Afetinho mascot" width="200"> | <img src="docs/images/caixinha.webp" alt="Letter box with nine sealed letters" width="200"> |

- **One letter a day**, with stationery, stickers, a silly virtual gift, drawings, photos, video and audio.
- **Streaks 🔥** for writing on consecutive school days. Weekends are a bonus, never required.
- **Missed days can be made up** until the reveal.
- **Wildcard letters 🃏**: a few extras (2 by default) for any classmate.
- **Everything stays sealed**: once a letter is sent, not even its author can reread it.
- **Phone reminders**, only for students who have not written that day.

### Reveal Day

| The gift box | The letters | Who was it? |
|:---:|:---:|:---:|
| <img src="docs/images/revelacao-caixa.webp" alt="A gift to open, announcing Reveal Day" width="200"> | <img src="docs/images/revelacao-cartinha.webp" alt="An open letter with stickers and reaction buttons" width="200"> | <img src="docs/images/revelacao-quem.webp" alt="A flipped card showing who wrote the letters, with confetti" width="200"> |

## What teachers see

<img src="docs/images/painel-hoje.webp" alt="Teacher panel showing who wrote today, who is missing and a map of letters by day" width="100%">

The tab names below are the Portuguese ones shown in the app.

- **Hoje** (Today): who has written, who has not, a nudge button and a student × day map, with a CSV download.
- **Brincadeira** (Game): dates, days off, reminder times, the draw with restrictions (e.g. siblings cannot draw each other) and the reveal.
- **Papel** (Paper): records handwritten letters, with a photo if you like, so nobody is left out for not having a phone.
- **Cartinhas** (Letters): reading and moderation. There is also an automatic swear-word filter, for Portuguese.
- **Escrever** (Write): one letter from you to each student. Those who received nothing from classmates come first.
- **Telão** (Big screen): the whole class reveal on a projector, one pair at a time.
- **Cartaz QR** (QR poster): an A4 page to print and hang in the classroom.

| Big-screen reveal | Classroom poster |
|:---:|:---:|
| <img src="docs/images/telao.webp" alt="Colorful big screen with the words Dia da Revelação" width="420"> | <img src="docs/images/painel-cartaz.webp" alt="Poster with a QR code that opens the app" width="420"> |

> Every person, letter and date in these images is fictional.

---

## Before using it with your class

The app handles data about children and teenagers. Agree on its use with the school and the families first.

- **CPF sign-in**: students sign in with their CPF, which is also their first password. Anyone who knows a classmate's CPF could sign in as them, so encourage students to change the password under *Perfil* (Profile). Login attempts are limited.
- **The CPF is never stored in plain text**: the database keeps a keyed hash (HMAC) and a masked version.
- **You can read every letter** in the panel. Tell your students.
- **GPS location** is removed from photos, videos and audio. For videos and audio, the server needs `ffmpeg`, which is already in the Docker image.
- **Attachments** open only for the teacher and, after the reveal, for the author and the recipient.
- **Never** commit the student list or the `.env.local` file. The `dados/` and `storage/` folders are already ignored.
- When the game is over, delete the letters under **Brincadeira → Zona de cuidado**.

---

## Run it on your computer

You need [Node.js 22](https://nodejs.org) and [PostgreSQL](https://www.postgresql.org) (tested on version 16), with an empty database created.

```bash
git clone https://github.com/dgd-yz/afetinho.git
cd afetinho
npm install
cp .env.example .env.local
npx web-push generate-vapid-keys
npm run dev
```

Fill in `.env.local` before `npm run dev`, using the keys generated by `web-push`. The app opens at `http://localhost:3000`, and the tables are created automatically on first start.

To try it with a pretend class (6 made-up students, with a game already running), leave the app open and run in another terminal:

```bash
npx tsx --env-file=.env.local scripts/dev-seed.ts --reset
```

> ⚠️ `--reset` deletes the students and letters in your local database. The script only accepts a database on `localhost`.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL address |
| `STORAGE_DIR` | Folder for photos, videos and audio |
| `CPF_PEPPER` | Secret used to hash the CPFs. **Do not change it after importing students** |
| `ADMIN_USER` and `ADMIN_PASSWORD` | Teacher sign-in |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` | Notifications |
| `APP_URL` | Public site address, used on the QR poster |

Other commands: `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`.

Without `ffmpeg` installed, videos and audio stay in their original format, including any location the phone recorded. The Docker image already includes `ffmpeg`.

**Different time zone?** The default is UTC−3. Change the `TZ` constant in `src/lib/time.ts`.

---

## Put it online

The app needs a server that stays on (the reminders run inside it), a permanent folder for files, and **HTTPS**, without which phones will not install the app or receive notifications. Run only **one** web process.

A ready-made `Dockerfile` is included and uses port 5000. The steps below use [Dokku](https://dokku.com), which turns a simple server into hosting with `git push`. Replace `amigo-do-afeto` and `cartinha.example.com` with your own.

### 1. On the server, once

```bash
dokku apps:create amigo-do-afeto

# Database
sudo dokku plugin:install https://github.com/dokku/dokku-postgres.git postgres
dokku postgres:create amigo-do-afeto-db
dokku postgres:link amigo-do-afeto-db amigo-do-afeto

# Permanent folder for photos, videos and audio
dokku storage:ensure-directory amigo-do-afeto
sudo chown -R 1000:1000 /var/lib/dokku/data/storage/amigo-do-afeto
dokku storage:mount amigo-do-afeto /var/lib/dokku/data/storage/amigo-do-afeto:/app/storage

# Domain and upload limit (videos up to 95 MB)
dokku domains:set amigo-do-afeto cartinha.example.com
dokku nginx:set amigo-do-afeto client-max-body-size 210m
dokku nginx:set amigo-do-afeto proxy-read-timeout 300s
```

`postgres:link` creates `DATABASE_URL` for you. At your domain provider, create an **A** record pointing to the server's IP address.

### 2. Secrets

Generate the values on your computer:

```bash
npx web-push generate-vapid-keys   # notification keys
openssl rand -hex 32               # use as CPF_PEPPER
openssl rand -base64 18            # use as ADMIN_PASSWORD
```

Then set them on the server:

```bash
dokku config:set --no-restart amigo-do-afeto \
  CPF_PEPPER=... \
  ADMIN_USER=professor \
  ADMIN_PASSWORD=... \
  VAPID_PUBLIC_KEY=... \
  VAPID_PRIVATE_KEY=... \
  VAPID_SUBJECT=mailto:you@example.com \
  APP_URL=https://cartinha.example.com
```

### 3. Push the code

In the project folder, on your computer:

```bash
git remote add dokku dokku@SERVER-IP:amigo-do-afeto
git push dokku main
```

### 4. HTTPS, on the server

```bash
sudo dokku plugin:install https://github.com/dokku/dokku-letsencrypt.git
dokku letsencrypt:set amigo-do-afeto email you@example.com
dokku letsencrypt:enable amigo-do-afeto
dokku letsencrypt:cron-job --add
```

### 5. Backup

Do this before and after the reveal:

```bash
dokku postgres:export amigo-do-afeto-db > database.dump
sudo tar czf files.tgz -C /var/lib/dokku/data/storage amigo-do-afeto
```

---

## Running the game

1. Sign in at **`/admin/entrar`** with `ADMIN_USER` and `ADMIN_PASSWORD`.
2. Under **Alunos** (Students), paste the list, one per line: `NAME;CPF` or `NAME 000.000.000-00`.
3. Under **Brincadeira**, set the dates, days off and reminder times.
4. Add restrictions, if any, and run the draw (**Sorteio**).
5. Print the **Cartaz QR**. Help the class install the app and turn on reminders. The **Avisos** (Notices) tab shows who is missing.
6. Click **Iniciar brincadeira** (Start the game).
7. Every day, check **Hoje** and record handwritten letters under **Papel**.
8. Near the end, use **Escrever** to send your own letters, especially to students who received few.
9. On the big day, click **Revelar agora** (Reveal now) and open **Telão** on the projector.

**Good to know**

- On iPhone, notifications require iOS 16.4 or later and the app added to the Home Screen from Safari.
- Notifications never show the name of the drawn friend.
- Making up a missed day counts the letter but resets the streak, unless the student has a **shield** 🛡️ (earned every 3 days in a row).
- If a student forgets their password, the **Senha = CPF** button under **Alunos** restores the initial one.

---

## Technology

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · PostgreSQL with Drizzle · Web Push · ffmpeg · Docker

The game rules (draw, streaks, days) live in `src/lib/rules.ts`, with tests in `src/lib/rules.test.ts`. Texts, stickers, gifts and writing prompts live in `src/lib/content.ts`.

## License

[MIT](LICENSE). You may use, modify and distribute the app, including at your school, as long as you keep the copyright notice and the license.

## Credits

- Afetinho mascot and stickers: original SVG artwork (`src/components/sticker.tsx`).
- 3D gifts and reactions: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, MIT license (`public/emoji/LICENSE-fluentui-emoji.txt`).
