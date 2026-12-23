# CodeHub

[![CI](https://github.com/abhaypry/codehub-latest/actions/workflows/ci.yml/badge.svg)](https://github.com/abhaypry/codehub-latest/actions/workflows/ci.yml)
![Angular](https://img.shields.io/badge/Angular-21-DD0031?logo=angular)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.3-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

A gamified platform for learning to code, inspired by Duolingo. Learners take short lessons and quizzes, earn XP, keep
streaks, complete daily quests and climb a leaderboard.

![CodeHub home page](docs/screenshots/home.jpg)

| Lesson path | Quiz |
|---|---|
| ![Lesson path](docs/screenshots/dashboard.jpg) | ![Quiz](docs/screenshots/quiz.jpg) |
| **Leaderboard** | **Daily quests** |
| ![Leaderboard](docs/screenshots/leaderboard.jpg) | ![Daily quests](docs/screenshots/quests.jpg) |

## Features

- **4 courses, 40 lessons, 200 quiz questions** covering C, C++, Java and C#
- **Hearts, XP, levels and streaks:** a failed quiz costs a heart, and hearts refill once a day
- **Daily and weekly quests** with bonus XP
- **Social:** profiles, avatars, following and a leaderboard
- **Dark, light and midnight themes**, following the device setting by default

## How it works

```mermaid
flowchart LR
  A["Angular 21 app"] -- "HTTPS + JWT" --> B["PHP REST API<br/>(Docker)"]
  B -- "SQL" --> C[("MySQL")]
  D["GitHub Actions"] -. "test and build" .-> A
  D -. "test and build" .-> B
```

The API lives in a separate repository, `codehub-api`.

## Engineering highlights

- **The server decides the score.** Quiz answers never reach the browser. The API grades quizzes, awards XP once per
  lesson and checks quest progress, so editing browser requests cannot earn quiz rewards.
- **Secure login.** Passwords are hashed, sessions use signed JWTs, and repeated wrong passwords lock the account
  for a while. Each private endpoint takes the user from the token, never from the request.
- **Fast first load.** Pages load on demand, which cut the first download from 805 kB to under 500 kB.
- **Modern Angular.** Standalone components, signals, functional guards and interceptors, and no zone.js.
- **Tested on every push.** Unit tests cover login, sessions and quizzes. The API has 47 end-to-end checks that run on
  MySQL and TiDB.

## Run it locally

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
```

```bash
npm start
```

Open <http://localhost:4200>. While developing, the app uses the API at `http://localhost/codehub-api` (XAMPP); see the
`codehub-api` README to set it up. The production build uses the hosted address. Both are in `API_BASE` in
`src/app/services/api.ts`.

```bash
npm test -- --watch=false
```

## Project structure

```
src/app/
├── pages/          One folder per screen, loaded on demand
├── services/       API calls, login session, theme
├── interceptors/   Adds the login token to API requests
├── guards/         Keeps private pages behind login
└── shared/         Navbar, sidebar, animated mascot
```

## Credits

Photos come from [Unsplash](https://unsplash.com/license) and are bundled as small WebP files.

- `src/assets/photos`: [C](https://images.unsplash.com/photo-1518770660439-4636190af475) [C++](https://images.unsplash.com/photo-1511512578047-dfb367046420) [Java](https://images.unsplash.com/photo-1447933601403-0c6688de566e) [C#](https://images.unsplash.com/photo-1517694712202-14dd9538aa97) [courses](https://images.unsplash.com/photo-1522202176988-66273c2fd55f) [quests](https://images.unsplash.com/photo-1550745165-9bc0b252726f) [leaderboard](https://images.unsplash.com/photo-1531482615713-2afd69097998)
- `src/assets/banners`: [4](https://images.unsplash.com/photo-1519681393784-d120267933ba) [5](https://images.unsplash.com/photo-1419242902214-272b3f66ee7a) [6](https://images.unsplash.com/photo-1451187580459-43490279c0fa) [7](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b) [8](https://images.unsplash.com/photo-1506744038136-46273834b3fb) [9](https://images.unsplash.com/photo-1507525428034-b723cf961d3e) [10](https://images.unsplash.com/photo-1448375240586-882707db888b) [11](https://images.unsplash.com/photo-1477959858617-67f85cf4f1df) [12](https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d) [13](https://images.unsplash.com/photo-1550684848-fac1c5b4e853)

Sound effects are generated in the browser with the Web Audio API (`src/app/services/sound.ts`).

## Author

Built by **Abhay Prajapati** as a final-year B.Tech project.
