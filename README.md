# EMS Suite

[![CI](https://github.com/1999Anjali1/employee-management-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/1999Anjali1/employee-management-frontend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

HR teams often track leave and document dates in spreadsheets. EMS Suite puts people, leave approvals and document expiry (QID, passport, visa) in one place, with an assistant that respects each person's role.

**[Open the live demo](https://employee-management-frontend-ivory-ten.vercel.app)** and choose a role: HR admin, Manager or Employee. There is nothing to install or sign up for. The free server can take about a minute to wake up, and all people in it are invented.

| Part | Built with |
|---|---|
| Web app (this repository) | Angular 21, TypeScript, Tailwind CSS 4, RxJS |
| [API](https://github.com/1999Anjali1/employee-management-backend) | Node.js, Express 5, PostgreSQL, Zod |
| Assistant | A language model that can only call the API's own checked functions |
| Tests | Vitest, Playwright, GitHub Actions |
| Hosting | Vercel, Render, Neon |

![Home page for HR](docs/screenshots/home-hr.png)

## Try this in two minutes

1. Open the demo as **Employee** and request a week of leave. Friday and Saturday are not counted.
2. Sign out, open it as **Manager** and approve the request.
3. Open it as **HR admin** and look at **Activity**. Every step is recorded there.
4. Ask the assistant "Whose documents expire soon?" in each role. The answer changes with the role.

## What each role can do

| | Employee | Manager | HR admin |
|---|---|---|---|
| Request leave and see the balance | ✓ | ✓ | ✓ |
| See who is away (but not why) | ✓ | ✓ | ✓ |
| Approve or reject leave | | Own team | Everyone else |
| See salaries | Own | Own | ✓ |
| Manage people, documents and access | | | ✓ |
| Read the activity log | | | ✓ |

There is no public sign up, because this is a company's private system. HR invites each person, and they choose their own password through a one-time link.

## The assistant

Ask "Who is away next week?" or "Book annual leave 2027-03-07 to 2027-03-09". It answers from live data, shows what it looked up, and **prepares** requests. Nothing is sent until you press Confirm.

![The assistant prepares a leave request](docs/screenshots/assistant.png)

## On a phone

![Home, the leave calendar and the people list on a phone](docs/screenshots/phone.png)

## How it fits together

```mermaid
flowchart LR
    B[Browser] -->|one address| V[Vercel<br/>Angular app]
    V -->|/api| R[Render<br/>Express API]
    R --> D[(Neon<br/>PostgreSQL)]
    R -->|question and allowed facts,<br/>never salaries| M[Language model]
```

## Design decisions

- **The session is an HttpOnly cookie**, not a token in `localStorage`, so scripts cannot read it. Vercel forwards `/api` to the API, which keeps everything on one origin.
- **The server decides, the app only reflects it.** Guards and hidden buttons are for convenience. Every rule is checked again by the API.
- **Leave is checked while you choose dates**, by the same server code that saves the request, so the preview and the result cannot differ.
- **One small `loader()` helper** loads every list. It drops answers to older questions, so fast typing in the search box never shows the wrong result.
- **Signals, `OnPush` and no Zone.js.** The first download is about 107 kB compressed.
- **Accessibility:** native dialogs, labelled controls, visible focus and a layout that works on a phone.

## Shared components

Every screen is built from one small library in `src/app/shared`, styled with **Tailwind CSS**. Colours are design tokens in `src/styles.css`, so a change in one place reaches the whole app.

| Component | What it does |
|---|---|
| `appButton` | Seven looks, sizes, icons and a loading state |
| `app-field`, `appInput` | Label, hint and error, connected to the control for screen readers |
| `app-select` | Dropdown with keyboard control, search for long lists and "add new" |
| `app-date-picker` | Calendar that starts on Sunday and shades Friday and Saturday |
| `app-popover`, `app-menu`, `app-dialog`, `app-confirm` | Floating layers that also work inside each other |
| `app-card`, `app-page-header`, `app-tabs`, `appTable`, `app-stat` | Page layout |
| `app-state`, `app-status`, `app-pager`, `app-toasts` | Loading, error and empty states, labels, paging and messages |

`app-select` and `app-date-picker` implement `ControlValueAccessor`, so they work with `formControlName` like a normal input. Nothing in `shared` knows about HR, so the library could move to another project.

## Run it locally

You need Node.js 22 and the [API](https://github.com/1999Anjali1/employee-management-backend) running on port 3000.

```bash
npm install
npm start        # http://localhost:4200, forwards /api to port 3000
```

## Tests

| Command | What it checks |
|---|---|
| `npm test` | Components and helpers, for example keyboard control in the dropdown |
| `npm run e2e` | The whole app in a real browser, with the real API and database. Run `npx playwright install chromium` once first |

The browser tests cover a leave request from the employee to the manager's approval, the assistant's Confirm step, what each role may open, use with the keyboard alone, and the width of eight pages on a phone. GitHub Actions runs everything on each push.

## Structure

```
src/app/
  core/        API client, session, guards, date helpers, loader
  shared/      the component library
  features/    one file for each screen, plus the assistant
e2e/           browser tests
```

More screens: [people](docs/screenshots/people.png), [one person](docs/screenshots/person.png), [calendar](docs/screenshots/calendar.png)

## What I would do next

- Half days and public holidays in the leave rules
- Uploading the document itself, not only its expiry date
- An email to the manager when a request arrives
