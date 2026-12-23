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

## Author

Built by **Abhay Prajapati** as a final-year B.Tech project.
