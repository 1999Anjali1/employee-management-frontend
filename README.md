# EMS Suite

HR teams often track leave and document dates in spreadsheets. EMS Suite puts people, leave approvals and document expiry (QID, passport, visa) in one place, with an assistant that respects each person's role.

This is the **Angular** app. The API is in [employee-management-backend](https://github.com/1999Anjali1/employee-management-backend) (Node.js, Express, PostgreSQL).

**Live demo:** https://employee-management-frontend-ivory-ten.vercel.app. Choose a role on the sign-in page. The free server can take about a minute to wake up.

![Home page for HR](docs/screenshots/home-hr.png)

## What each role can do

| | Employee | Manager | HR admin |
|---|---|---|---|
| Request leave and see the balance | ✓ | ✓ | ✓ |
| See who is away (but not why) | ✓ | ✓ | ✓ |
| Approve or reject leave | | Own team | Everyone else |
| See salaries | Own | Own | ✓ |
| Manage people, documents and access | | | ✓ |
| Read the activity log | | | ✓ |

## The assistant

Ask "Who is away next week?" or "Book annual leave 2027-03-07 to 2027-03-09". It answers from live data, shows what it looked up, and **prepares** requests. Nothing is sent until you press Confirm.

![The assistant prepares a leave request](docs/screenshots/assistant.png)

## Design decisions

- **The session is an HttpOnly cookie**, not a token in `localStorage`, so scripts cannot read it. Vercel forwards `/api` to the API, which keeps everything on one origin.
- **The server decides, the app only reflects it.** Guards and hidden buttons are for convenience. Every rule is checked again by the API.
- **Leave is checked while you choose dates**, by the same server code that saves the request, so the preview and the result cannot differ.
- **One small `loader()` helper** loads every list. It drops answers to older questions, so fast typing in the search box never shows the wrong result.
- **Signals, `OnPush` and no Zone.js.** The first download is about 107 kB compressed.
- **Accessibility:** native dialogs, labelled controls, visible focus and a layout that works on a phone.

## Run it locally

Start the [API](https://github.com/1999Anjali1/employee-management-backend) first. It listens on port 3000.

```bash
npm install
npm start        # http://localhost:4200, forwards /api to port 3000
npm test
npm run build
```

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

## Structure

```
src/app/
  core/        API client, session, guards, date helpers, loader
  shared/      the component library
  features/    one file for each screen, plus the assistant
```

More screens: [person](docs/screenshots/person.png), [calendar](docs/screenshots/calendar.png)
