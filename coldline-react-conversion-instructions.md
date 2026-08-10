# Coldline HTML → React Conversion Instructions

Paste this into your Claude project's custom instructions (or CLAUDE.md) so every
conversation follows the same rules. The full prompt pack with the 13 step-by-step
prompts is in `coldline-html-to-react-prompts.md` in this project's files.

---

## Project goal

Convert `coldline_prototype.html` — a single-file cold-chain logistics monitoring
dashboard — into a modular React + TypeScript application. The HTML file is the
single source of truth for design and behaviour. Every React component must
visually match the corresponding section of the HTML when compared side by side.

## Tech stack (non-negotiable)

- **Build tool**: Vite
- **Framework**: React 18 + TypeScript (strict, no `any`)
- **Styling**: Tailwind CSS v3 — no separate `.css` files for components. Convert
  every CSS rule from the HTML `<style>` block to Tailwind utility classes on the
  JSX element it styles.
- **State & data**: Redux Toolkit + RTK Query (`@reduxjs/toolkit` +
  `@reduxjs/toolkit/query/react`)
- **Charts**: Chart.js + react-chartjs-2 (replaces the hand-drawn SVG band chart)
- **Routing**: react-router-dom v6
- **Fonts**: Inter (body), Space Grotesk (display/headings), Roboto Mono (numbers,
  IDs, timestamps) — loaded via Google Fonts `<link>` in index.html

## Design tokens

These CSS custom properties from the HTML `:root` MUST be defined as named colours
in `tailwind.config.ts` under `theme.extend.colors`. Never inline hex values in
components — always reference the token name.

| Token       | Hex     | Tailwind name   |
|-------------|---------|-----------------|
| --ink       | #10222B | ink             |
| --ink-soft  | #1B3541 | ink-soft        |
| --canvas    | #F2F5F6 | canvas          |
| --surface   | #FFFFFF | surface         |
| --line      | #DDE4E7 | line            |
| --text      | #10222B | text            |
| --muted     | #5E7480 | muted           |
| --faint     | #8CA0A9 | faint           |
| --safe      | #0E7C66 | safe            |
| --safe-bg   | #DCEFE9 | safe-bg         |
| --warn      | #C8891B | warn            |
| --warn-bg   | #FAF0DC | warn-bg         |
| --crit      | #B3261E | crit            |
| --crit-bg   | #FBE4E2 | crit-bg         |
| --steel     | #2E7FA8 | steel           |

Fonts: `display` = Space Grotesk, `body` = Inter, `mono` = Roboto Mono.
Box shadow token `card` = `0 12px 40px rgba(16,34,43,.22)`.
Animations: `fade` (0.14s opacity), `pop` (0.16s translateY+scale), `slide`
(0.18s translateX) — define as keyframes in the Tailwind config.

## File structure

```
src/
  app/
    store.ts              # Redux store + RTK Query middleware
    hooks.ts              # Typed useAppDispatch / useAppSelector
  api/
    coldlineApi.ts        # RTK Query injectEndpoints slice
    fixtures.ts           # Seed data ported from the HTML
    types.ts              # Shipment, Device, User, Breach, AuditEntry, etc.
  components/
    ui/                   # Button, Card, Pill, Field, Modal, Toast, Banner, ...
    charts/               # TemperatureBandChart.tsx (Chart.js)
    layout/               # Sidebar, TopBar, AppShell
  features/
    auth/                 # LoginPage, authSlice
    shipments/            # ShipmentsListPage, ShipmentDetailPage, dialogs
    devices/              # DevicesPage, dialogs
    thresholds/           # ThresholdCard, ThresholdsPage
    breaches/             # BreachesPage
    users/                # UsersPage, ChangeRoleDialog
    audit/                # AuditLog (shared card)
    demo/                 # SimBar, simulationSlice, SimulationProvider
  routes.tsx
  main.tsx
  index.css
```

## Data layer rules

1. RTK Query is the single source of truth for server data. The prototype's
   in-memory `S` object maps to API endpoints.
2. For the prototype phase, each endpoint uses a `queryFn` that returns fixture
   data (the seed arrays from the HTML) with a small artificial delay. When the
   Django backend is ready, remove the `queryFn` overrides and `fetchBaseQuery`
   with `baseUrl: '/api'` hits the real endpoints.
3. Every mutation endpoint must declare `invalidatesTags` so the affected list
   refetches automatically (e.g. `createShipment` invalidates `Shipments`).
4. When JWT auth lands, replace `authSlice` with an async thunk that posts to
   `/api/auth/login`, stores the token, and configure `prepareHeaders` in
   `fetchBaseQuery` to inject `Authorization: Bearer <token>`.

## Role-based access control

- `role` ('Admin' | 'User') lives in the Redux auth slice.
- Replace every `isAdmin()` check in the HTML with `useAppSelector(selectIsAdmin)`.
- Admin-only UI (create/edit/delete buttons, Users nav item, threshold editing,
  cooling relay commands) must be hidden for Users, not just disabled.
- The Users nav link is dimmed with an "admin" tag when the role is User.
- The last-admin guard (cannot demote the only Admin) must be preserved in
  ChangeRoleDialog.
- Self-demotion (Admin → User on your own account) must show a danger
  confirmation dialog before committing — this is a one-way door in a session.

## Chart.js rules (TemperatureBandChart)

Replaces the SVG `bandChart()` function (HTML lines 586-621). Requirements:

- Line chart of the shipment's temperature series (last 40 points).
- Shaded safe-band rectangle between min and max (fill colour safe-bg).
- Dashed horizontal lines at min/max, safe colour, with right-aligned labels
  ("MAX x.x °C" / "MIN x.x °C").
- Line colour: steel when in band, crit when out of band. Use Chart.js segment
  colour callbacks or split into two datasets.
- Red dots on out-of-band points.
- Hollow circle marker on the most recent point (steel or crit).
- X-axis: time labels (HH:MM) at start and end. Span = series.length ×
  thresholds.interval seconds before the current sim clock.
- Mono font for ticks, faint colour, 9.5px.
- No legend. Minimal grid. Height 220px (240px on detail page — accept a prop).
- aria-label describing the current value and band status.
- Register only the Chart.js components you use (tree-shake for bundle size).

## Modal, toast, and form behaviour

- Modal must implement a focus trap (Tab cycles within, Shift+Tab reverses, Esc
  closes, backdrop click closes). Focus the first interactive element on open;
  restore focus to the trigger on close.
- Toasts: bottom-right stack, auto-dismiss after 5.2s, dismiss button, slide-in
  animation, `role="status"` + `aria-live="polite"`.
- Form validation: validate on blur (not on every keystroke), clear the error on
  input. On submit, validate all fields; if any fail, focus the first invalid
  field and show a form-level error count.
- Port every `validate()` function from the HTML dialog definitions exactly,
  including the regexes (`/^SH-\d{4}$/`, `/^[a-z0-9]+(-[a-z0-9]+)*$/`) and the
  referential-integrity checks (a device can only belong to one shipment).

## Responsive design (below 960px)

Match the HTML media query (lines 187-208):

- Sidebar becomes a horizontal scroll bar (flex-row, overflow-x-auto).
- KPI and tiles grids drop to 2 columns.
- rowsplit and two-column grids collapse to single column.
- Content padding shrinks to 16px; top bar to 14px/16px.
- Table font 12px; columns marked `.hide-sm` are hidden.
- Demo bar wraps; toasts span full width at the bottom.

## Accessibility

- All interactive elements keyboard reachable.
- `focus-visible` outline: 2px solid steel, offset 2px.
- `prefers-reduced-motion: reduce` disables all animations and transitions.
- Chart has an aria-label describing current value and band status.
- Admin-locked nav links have `aria-disabled="true"`.
- Modal has `role="dialog"` + `aria-modal="true"`; confirm dialogs use
  `role="alertdialog"`.

## Simulation / demo bar

The HTML drives live data with a `setInterval` tick and a bottom-fixed demo bar.
Port both:

- A `simulationSlice` holds: `running`, `tickMs`, `clock`, `forcedShipmentId`.
- A `<SimulationProvider>` runs the tick loop in a `useEffect`, applies the drift
  math (random drift, forced drift +0.85, relay cooling -0.55, pull-to-seed),
  evaluates breach rules (TEMP_MAX, TEMP_MIN, TEMP_RECOVERED, auto-relay
  engagement, hysteresis release, RH_MAX, SHOCK_MAX), and dispatches updates via
  RTK Query `updateQueryData` so subscribed components re-render.
- SimBar: "Force temperature excursion", "Toggle device offline", Pause/Resume,
  speed select (1x/2.5x/6x), sim clock label. Hidden until logged in.
- If the school project later connects to real Azure IoT Hub telemetry via
  Django, the SimulationProvider can be removed and RTK Query polling takes over.

## How to run the conversion

1. Open `coldline_prototype.html` in a browser tab — this is the visual reference.
2. Run the prompts from `coldline-html-to-react-prompts.md` in order (Prompts
   1-5 foundational, 6-11 screens, 12 simulation, 13 polish).
3. After each prompt, run `npm run dev` and visually diff the React app against
   the HTML prototype. Fix any drift before moving to the next prompt.
4. Keep the HTML file open throughout — every prompt references exact line numbers
   in it.
5. When the Django backend is ready, remove the fixture `queryFn` overrides in
   `coldlineApi.ts` and the real endpoints are used automatically.

## Backend contract (when Django is ready)

Match these endpoint paths:

| Resource     | GET        | POST   | PATCH/PUT  | DELETE     |
|--------------|------------|--------|------------|------------|
| Shipments    | /api/shipments/ | /api/shipments/ | /api/shipments/:id/ | /api/shipments/:id/ |
| Devices      | /api/devices/   | /api/devices/   | /api/devices/:id/   | /api/devices/:id/   |
| Breaches     | /api/breaches/  | —               | —                   | —                   |
| Thresholds   | /api/thresholds/ | —             | /api/thresholds/    | —                   |
| Users        | /api/users/    | —               | /api/users/:id/    | —                   |
| Audit log    | /api/audit/    | —               | —                   | —                   |
| Auth         | —              | /api/auth/login | —                  | —                   |
| Cooling relay| —              | /api/shipments/:id/cooling/ | —      | —                   |
| Buzzer       | —              | /api/shipments/:id/buzzer/  | —      | —                   |

All list endpoints should accept standard DRF pagination
(`?page=1&page_size=50`) and return `{ count, next, results }`.
