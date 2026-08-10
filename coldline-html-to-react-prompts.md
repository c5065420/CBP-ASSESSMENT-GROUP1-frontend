# Coldline HTML → React Conversion — Prompt Pack

This document converts `coldline_prototype.html` (a single-file cold-chain logistics
monitoring dashboard) into a modular **React + TypeScript + Tailwind + RTK Query +
Chart.js** application while preserving the original visual design and behaviour.

The original file lives at `projects/cloudline-cbp-UD9lGHXRTLKOCYiYBR2eKg/files/coldline_prototype.html`.
Read it in full before starting — every prompt below assumes you have its CSS variables,
markup structure, and JS state machine in front of you.

---

## How to use these prompts

- Run them **in order**. Each prompt produces files the next one imports.
- Each prompt is self-contained — paste it into your AI coding assistant (Cursor,
  Copilot Chat, Claude, etc.) as its own conversation turn.
- After each prompt, run `npm run dev` and visually diff against the HTML prototype
  opened in a browser. Fix drift before moving on.
- Keep the original `coldline_prototype.html` open in a tab as the design source of
  truth. Pixel-match colours, spacing, and component shapes.
- The prompts assume **Vite + React + TS**, **Tailwind v3**, **RTK Query**, and
  **Chart.js** (`chart.js` + `react-chartjs-2`).

---

## Architecture decisions (apply across all prompts)

1. **Stack**: Vite, React 18, TypeScript, Tailwind CSS v3, `@reduxjs/toolkit`,
   `@reduxjs/toolkit/query/react`, `chart.js`, `react-chartjs-2`, `react-router-dom`.
2. **Design tokens**: The CSS variables in `:root` of the HTML become a Tailwind
   theme extension in `tailwind.config.ts`. Do NOT inline hex values — reference
   the tokens. Token map (see Prompt 1 for the exact config):
   - `--ink #10222B`, `--ink-soft #1B3541`, `--canvas #F2F5F6`, `--surface #fff`
   - `--line #DDE4E7`, `--text #10222B`, `--muted #5E7480`, `--faint #8CA0A9`
   - `--safe #0E7C66`, `--safe-bg #DCEFE9`, `--warn #C8891B`, `--warn-bg #FAF0DC`
   - `--crit #B3261E`, `--crit-bg #FBE4E2`, `--steel #2E7FA8`
   - Fonts: `Space Grotesk` (display), `Inter` (body), `Roboto Mono` (mono)
3. **Data layer**: RTK Query is the single source of truth. The prototype's in-memory
   `S` object maps to API endpoints. For the prototype phase, use a `baseQuery` that
   returns fixture data (the seed arrays from the HTML) so the UI works with no
   backend; swap to the Django backend URL later by changing `baseUrl`.
4. **Role-based access**: `role` lives in Redux auth slice. Replace the prototype's
   `isAdmin()` checks with a `useAppSelector(selectRole) === 'Admin'` hook. The
   login form's role switch stays for the prototype.
5. **Charts**: Replace the hand-drawn SVG `bandChart()` with a Chart.js line chart
   using `react-chartjs-2`. Recreate the shaded safe-band region (annotation plugin
   or a custom background dataset), the in-band/out-of-band colour split, and the
   current-value marker. See Prompt 7.
6. **Modals & toasts**: Build reusable React components that replicate the focus-trap,
   Esc-to-close, and backdrop-click behaviour of the original `openForm` / `openConfirm`
   / `toast` helpers.
7. **File layout**:
   ```
   src/
     app/
       store.ts
       hooks.ts
     api/
       coldlineApi.ts        # RTK Query slice
       fixtures.ts           # seed data ported from the HTML
     components/
       ui/                   # Button, Card, Pill, Field, Modal, Toast, Banner, ...
       charts/               # TemperatureBandChart.tsx
       layout/              # Sidebar, TopBar, AppShell
     features/
       auth/                # Login, authSlice
       shipments/           # ShipmentsList, ShipmentDetail
       devices/             # DevicesList
       thresholds/          # ThresholdsCard
       breaches/            # BreachesList
       users/               # UsersList
       audit/               # AuditLog
       demo/                # SimBar (simulation controls)
     pages/
     routes.tsx
     main.tsx
     index.css
   ```
8. **Tailwind, not CSS files**: Convert every CSS rule in the HTML `<style>` block to
   Tailwind utility classes on the JSX element it styles. Compound selectors
   (`.field.bad input`) become conditional class strings. The only CSS left in
   `index.css` should be: font imports, `@tailwind` directives, the `:root` token
   fallbacks, and the two `@keyframes` animations (`fade`, `pop`, `slide`) — port
   those to Tailwind `animate-*` extensions.

---

## Prompt 1 — Project scaffold, Tailwind theme, and design tokens

```
Scaffold a new Vite + React 18 + TypeScript project named "coldline-dashboard".
Install and configure: tailwindcss v3, @reduxjs/toolkit, @reduxjs/toolkit/query/react,
react-router-dom, chart.js, react-chartjs-2.

Create tailwind.config.ts with a theme.extend that mirrors EXACTLY these CSS custom
properties from the source HTML (read projects/.../coldline_prototype.html lines 11-19):

  ink:#10222B, ink-soft:#1B3541, canvas:#F2F5F6, surface:#fff,
  line:#DDE4E7, text:#10222B, muted:#5E7480, faint:#8CA0A9,
  safe:#0E7C66, safe-bg:#DCEFE9, warn:#C8891B, warn-bg:#FAF0DC,
  crit:#B3261E, crit-bg:#FBE4E2, steel:#2E7FA8

Add these as named colours (e.g. ink, "ink-soft", canvas, surface, line, text, muted,
faint, safe, "safe-bg", warn, "warn-bg", crit, "crit-bg", steel).

Add font families:
  display: ["Space Grotesk", "system-ui", "sans-serif"]
  body:   ["Inter", "system-ui", "-apple-system", "sans-serif"]
  mono:   ["Roboto Mono", "ui-monospace", "Menlo", "monospace"]

Set the default body font to Inter.

Add a boxShadow token "card" = "0 12px 40px rgba(16,34,43,.22)".

Add keyframe animations to theme.extend.keyframes + animation:
  fade  (opacity 0->1, .14s)
  pop   (translateY(10px) scale(.98) opacity 0 -> none, .16s)
  slide (translateX(16px) opacity 0 -> none, .18s)

Wire up a Redux store with an empty RTK Query api slice placeholder and a root
reducer. Export typed hooks useAppDispatch / useAppSelector from app/hooks.ts.

Set up react-router with a single placeholder Home page so `npm run dev` shows a
blank canvas-coloured screen. Add the Google Fonts <link> tags for Inter,
Space Grotesk, and Roboto Mono to index.html.

Output every file you create. Do not write feature code yet.
```

---

## Prompt 2 — Fixtures, types, and the RTK Query API slice

```
Port the seed data and TypeScript types from coldline_prototype.html (lines 284-318
and the CARGO / FIRMWARE constants) into:

  src/api/fixtures.ts   — CARGO, FIRMWARE, initial shipments, devices, users,
                          breaches (empty), audit (empty), thresholds, hysteresis
  src/api/types.ts      — Shipment, Device, User, Breach, AuditEntry, Thresholds,
                          CargoSpec, Role, plus a BreachStatus union

Define src/api/coldlineApi.ts as an RTK Query injectEndpoints slice using
fetchBaseQuery with baseUrl "/api" (Django backend). For the prototype phase,
override each endpoint's queryFn to return the matching fixture array wrapped in
{ data } with a small artificial delay. Provide these endpoints:

  getUsers           -> User[]
  getShipments       -> Shipment[]
  getDevices         -> Device[]
  getBreaches        -> Breach[]
  getThresholds      -> Thresholds + hysteresis
  getAuditLog        -> AuditEntry[]
  getMe              -> { user, role }   (resolves from the auth slice or fixture)

  Mutation endpoints (prototype: update fixture + return updated object):
    createShipment, updateShipment, deleteShipment
    registerDevice, updateDevice, deleteDevice
    updateThresholds, resetThresholds
    changeRole
    setCoolingRelay(mutation: { shipmentId, engaged })
    soundBuzzer(mutation: { shipmentId })
    acknowledgeBreach(mutation: { shipmentId })
    exportBreachesCsv  -> returns the rows as a download

Tag the relevant endpoints with providesTags/invalidatesTags so a mutation
refetches the affected list (e.g. createShipment invalidates Shipments).

Export typed hooks (useGetShipmentsQuery, useCreateShipmentMutation, etc.).
Output all three files in full.
```

---

## Prompt 3 — Auth slice and the Login screen

```
Create src/features/auth/authSlice.ts:
  state: { user: string | null; role: 'Admin' | 'User' | null }
  actions: login({ user, role }), logout()
  selector: selectRole, selectIsAdmin, selectCurrentUser

Create src/features/auth/LoginPage.tsx that reproduces the #login section of
coldline_prototype.html (lines 213-243) as Tailwind-styled JSX:

  - Two-pane layout: left "brandpane" with ink background, the COLDLINE wordmark,
    the "Every shipment, inside the band." headline (with "inside the band." in
    safe colour), the subtitle, and the SVG motif (port the inline SVG exactly).
  - Right "formpane" with a 340px form: email field, password field, a
    "SIGN IN AS" select (Admin / User), and a wide submit button.
  - Inline validation matching the HTML: email regex, password >= 6 chars. Show
    field-level error messages in crit colour with the .bad border style.
  - The "Prototype only" note at the bottom.
  - On submit (valid), dispatch login({ user, role }) and navigate to /shipments.

Use the Field, Button primitives from Prompt 4 if available; otherwise inline the
styles and refactor when Prompt 4 lands. Match the prototype's exact spacing,
border radius (7px), field heights (42px), and the select's custom caret.
Output the full component.
```

---

## Prompt 4 — Shared UI primitives

```
Build the reusable presentational components that the HTML uses repeatedly. Create
one file per component under src/components/ui/. Each must use Tailwind classes
that reproduce the corresponding CSS in coldline_prototype.html.

Components to build (CSS reference lines in parens):

  Button.tsx       (lines 53-61)  variants: default | ghost | danger | warn;
                                 sizes: default | sm; wide; disabled state
  Card.tsx         (lines 91-95)  surface bg, line border, 10px radius, 22px pad,
                                 optional header with title + cardsub + actions slot
  Pill.tsx         (lines 103-107) variants: safe | warn | crit | idle
  Banner.tsx       (lines 118-124) variants: crit | warn | safe; title, body, action slot
  Kpi.tsx          (lines 98-102)  accent left bar, big display-font number, label,
                                 optional corner note
  Field.tsx        (lines 44-52)  label (with required asterisk), input or select,
                                 hint, error message, bad state; heights 42px,
                                 custom select caret via a background image utility
  Modal.tsx        (lines 155-167) backdrop + centered panel, focus trap, Esc to
                                 close, backdrop click to close, mhead/mbody/mfoot
                                 slots; narrow variant; pop animation
  ConfirmDialog.tsx (lines 507-527) thin wrapper over Modal for confirm/danger flows
  Toast.tsx + ToastProvider.tsx (lines 169-178) toast stack at bottom-right,
                                 variants ok | warn | err; auto-dismiss 5.2s;
                                 dismiss button; slide animation; accessible region
  EmptyState.tsx   (lines 150-153) dashed border, title, body, action slot
  StatusPill.tsx   helper that maps a shipment status string to the right pill
                                 variant (IN BAND -> safe, BREACH -> crit, OFFLINE ->
                                 warn, NO DEVICE -> idle)

Each component must accept className for overrides and forward refs where sensible.
Output all files. Add a brief Storybook-style example block at the bottom of each
showing usage, commented out, so reviewers can see intent.
```

---

## Prompt 5 — App shell: Sidebar, TopBar, and layout

```
Build the authenticated application shell that wraps every view. Reference the
#app / aside / header.top / .content structure in coldline_prototype.html
(lines 245-262 and the CSS at lines 63-88).

Create:

  src/components/layout/Sidebar.tsx
    - ink background, 232px wide (flex-shrink-0)
    - Brand block: "COLDLINE" in display font + "cold-chain monitoring" subtitle
    - Nav links from the NAV array (lines 1161-1167): Shipments, Devices,
      Thresholds, Breach log (with a count badge), Users (adminOnly -> dimmed
      with an "admin" tag when role !== Admin)
    - Active link: ink-soft background, safe left border, bold
    - Bottom "who" block: avatar (initials), name, role, Sign out button
    - Responsive: on <960px becomes a horizontal scroll bar (lines 187-197)

  src/components/layout/TopBar.tsx
    - white bg, line bottom border, 18px/32px padding
    - Page title (display font, 22px) + subtitle
    - Right side: bell (unread breach count) + role chip
    - Subtitle includes the sim clock time

  src/components/layout/AppShell.tsx
    - flex row: Sidebar + main (flex-1)
    - main contains TopBar + a <Outlet/> content area (28px/32px padding,
      90px bottom padding to clear the demo bar)
    - Renders <ToastProvider/> and <SimBar/> (SimBar built in Prompt 12)
    - Guard: if no role in auth slice, redirect to /login

Wire react-router routes:
  /login           -> LoginPage
  /                -> AppShell (protected)
    index          -> redirect to /shipments
    /shipments     -> ShipmentsListPage
    /shipments/:id -> ShipmentDetailPage
    /devices       -> DevicesPage
    /thresholds    -> ThresholdsPage
    /breaches      -> BreachesPage
    /users         -> UsersPage (admin only; redirect non-admins to /shipments)

Output all layout files and the router config.
```

---

## Prompt 6 — Shipments list view (KPIs + table + breach feed)

```
Build src/features/shipments/ShipmentsListPage.tsx reproducing the viewShipments()
function (coldline_prototype.html lines 875-944).

Use RTK Query hooks: useGetShipmentsQuery, useGetDevicesQuery, useGetBreachesQuery.

Layout (top to bottom):
  1. KPI row (4 cards via Kpi.tsx): Active shipments, Inside the band,
     Breaching now, Not reporting. Compute counts from the shipments list using
     the same statusOf() logic (lines 351-357). Corner notes match the HTML
     (e.g. "no spare devices", "3 spare devices").
  2. Two-column rowsplit:
     - Left card: "Temperature" header with an inline shipment <select> and a
       status pill, then the TemperatureBandChart (built in Prompt 7 — leave a
       <TemperatureBandChart shipment={focus} /> placeholder if not ready).
     - Right card: "Breach feed" — scrollable list of the latest 8 breaches,
       each a feeditem with left border colour, time, shipment id, detail, rule.
  3. Full-width "Active shipments" card with a table: columns SHIPMENT, ROUTE,
     CARGO (hide-sm), DEVICE (hide-sm), TEMP, STATUS, and an actions column
     (Edit / Delete link buttons) visible only to Admins. Rows are clickable ->
     navigate to /shipments/:id.

Port the empty state ("No shipments yet") for the no-data case, with a
"Create the first shipment" button for admins (the dialog is built in Prompt 9).

Admin actions (New shipment button in card head) should be hidden for Users.

Output the full component and any small subcomponents (KpiRow, BreachFeedItem,
ShipmentsTable). Keep statusOf() and route() helpers in a shared
src/features/shipments/shipmentUtils.ts.
```

---

## Prompt 7 — Temperature band chart (Chart.js)

```
Replace the hand-drawn SVG bandChart() (coldline_prototype.html lines 586-621)
with a Chart.js implementation.

Create src/components/charts/TemperatureBandChart.tsx using react-chartjs-2's
<Line> component.

Requirements (match the SVG chart's visual contract):
  - Line chart of the shipment's temperature series (s.series, last 40 points).
  - Y-axis auto-scales with a small pad above/below the band, same as the SVG.
  - Draw the safe band as a shaded rectangle between min and max. Use the
    chart.js annotation plugin (chartjs-plugin-annotation) OR a second invisible
    dataset with two background-filled points. Fill colour = safe-bg (#DCEFE9).
  - Horizontal dashed lines at min and max, safe colour, labelled
    "MAX x.x °C" / "MIN x.x °C" at the right edge (annotation label).
  - The temperature line colour: steel (#2E7FA8) when in band, crit (#B3261E)
    when out of band. Simplest approach: split the series into in-band and
    out-of-band segments (two datasets) exactly like the SVG's "runs" logic
    (lines 603-611), or use a single dataset with a segment colour callback
    (Chart.js supports `segment: { borderColor: ctx => ... }`).
  - Red dots on points that are out of band (pointBackgroundColor per-point).
  - A larger hollow circle on the most recent point, steel or crit depending on
    its status.
  - X-axis: time labels (hh:mm) at start and end; the span is
    series.length * thresholds.interval seconds before the current sim clock.
  - Mono font for axis ticks (Chart.js `ticks.font.family = 'Roboto Mono'`),
    faint colour (#8CA0A9), small (9.5px).
  - No legend, no tooltip title, minimal grid. Height 220px (240px on the detail
    page — accept a `height` prop).
  - Accessibility: an aria-label string matching the SVG's, e.g.
    "Temperature for SH-2418 against a 2 to 8 degree band. Currently 4.4
    degrees, inside the band."

Register the required Chart.js components (CategoryScale, LinearScale,
PointElement, LineElement, Filler, Tooltip, + annotation plugin if used) at the
top of the file.

Accept props: { shipment: Shipment; band: {min,max}; intervalSeconds: number;
clockSeconds: number; height?: number }.

Output the full component. Include a short comment explaining the segment-colour
approach you chose.
```

---

## Prompt 8 — Shipment detail view

```
Build src/features/shipments/ShipmentDetailPage.tsx reproducing viewDetail()
(coldline_prototype.html lines 946-1001).

Read the shipment id from the route param. Use useGetShipmentsQuery and select
the matching shipment; useGetBreachesQuery filtered by shipment id.

Layout:
  1. Breadcrumb note "Shipments / SH-XXXX".
  2. Status banner (Banner.tsx) — crit / warn / safe / no-device variants matching
     the four branches in the HTML. Admin gets an action button (Acknowledge /
     Inspect device / Assign device).
  3. Tiles row (4 cards): Temperature, Humidity, Shock peak, Last GPS fix.
     Big mono value, label, sub-note. Colour the value safe/warn/crit based on
     thresholds (same conditions as the HTML).
  4. Two-column rowsplit.wide:
     - Left: "Temperature history" card with the TemperatureBandChart at 240px,
       card head with an "Edit shipment" ghost button (admin only).
     - Right: "Cooling control" card (warn top border). Shows the relay state
       (ENGAGED/IDLE), the engage/disengage button (warn/danger), a "Sound
       buzzer" ghost button. Disable both when the device is offline and show
       the warning note. For Users, show a "Admin role required" banner.
  5. "Event timeline" card: list of breaches for this shipment (max 6) with a
     coloured dot, time, rule + detail. Empty state when none.

Wire the relay and buzzer buttons to the setCoolingRelay and soundBuzzer RTK
Query mutations. Acknowledge button calls acknowledgeBreach. Each should fire a
toast on success.

Handle the "no shipment selected" empty state with a link back to /shipments.

Output the full component plus any subcomponents (DetailTiles, CoolingControl,
EventTimeline).
```

---

## Prompt 9 — Modal-driven CRUD dialogs (shipments + devices)

```
Port the dialog functions from coldline_prototype.html (lines 626-794) to React
components that use the Modal.tsx and ConfirmDialog.tsx primitives from Prompt 4.

Create under src/features/shipments/dialogs/:
  NewShipmentDialog.tsx    — dlgNewShipment (lines 635-679)
  EditShipmentDialog.tsx   — dlgEditShipment (lines 681-704)
  DeleteShipmentDialog.tsx — dlgDeleteShipment (lines 706-721)

Create under src/features/devices/dialogs/:
  RegisterDeviceDialog.tsx — dlgRegisterDevice (lines 723-750)
  EditDeviceDialog.tsx     — dlgEditDevice (lines 752-777)
  DeleteDeviceDialog.tsx   — dlgDeleteDevice (lines 779-794)

Each dialog:
  - Uses the Field.tsx primitive for form fields.
  - Replicates the exact field definitions: name, label, type, value, options,
    required, hint, placeholder, and the validate() functions. Port the regexes
    (REF_RE /^SH-\d{4}$/, DEV_RE) and the referential-integrity checks
    (shipmentUsing, freeDevices, deviceOptions).
  - On submit, calls the matching RTK Query mutation and shows a toast.
  - DeleteShipmentDialog and DeleteDeviceDialog use ConfirmDialog with danger
    styling and the exact body copy (including the device-release and breach-
    record notes).
  - The "blocked" empty-state variant (e.g. "No unassigned devices" in
    NewShipmentDialog when freeDevices is empty) must render inside the modal
    using EmptyState.tsx, with the action button that navigates to /devices.

Each dialog is controlled (open/onClose props) and renders nothing when closed.
Create a useDialog hook or a DialogProvider that manages which dialog is open so
the list pages can trigger them from data-act-style buttons.

Output all dialog components and the dialog-management hook/provider.
```

---

## Prompt 10 — Devices view + Thresholds card

```
Build two pages that share the threshold card.

src/features/devices/DevicesPage.tsx — reproduces viewDevices() (lines 1003-1033):
  - Two-column rowsplit.wide:
    Left card: "Registered devices" table (DEVICE ID, SHIPMENT, FIRMWARE, BATTERY,
    STATUS, actions). Battery coloured warn when <25%. Status pill safe/warn.
    Admin gets Register/Edit/Delete buttons. Empty state with "Register the first
    device". Offline-device warning banner below the table when any device is
    offline (list the device ids).
    Right card: the ThresholdCard (below).
  - Below: AuditLog card (Prompt 11).

src/features/thresholds/ThresholdCard.tsx — reproduces thresholdCard() (lines
1035-1061) and viewThresholds() (lines 1087-1099):
  - A controlled form bound to local "draft" state that survives live re-renders
    (the HTML uses S.draft for this — replicate with useState).
  - Six fields: min, max, rhMax, shockMax, interval, hysteresis. Number inputs,
    step matches the HTML (0.5 / 0.1).
  - Show an "UNSAVED" pill when dirty (compare draft to saved thresholds).
  - Save / Discard buttons (disabled when not dirty). Reset-to-defaults link.
  - Save validation: port every check from lines 1316-1323 (min < max, rh 1-100,
    shock > 0, interval >= 1, hysteresis >= 0, hysteresis < band width). Show
    errors inline in crit colour.
  - Before saving a narrower band, if bandImpact() (lines 1077-1085) finds
    shipments that would newly breach, open a ConfirmDialog listing them — same
    copy as the HTML (lines 1340-1350).
  - On save, call updateThresholds mutation; on reset, call resetThresholds.
  - Read-only banner for Users.

src/features/thresholds/ThresholdsPage.tsx — rowsplit.wide with the ThresholdCard
on the left and a "How this behaves" explainer card on the right (port the three
note paragraphs from lines 1089-1097), then the AuditLog card.

Output all three files. Put bandImpact(), thCurrent(), thDirty() helpers in
src/features/thresholds/thresholdUtils.ts.
```

---

## Prompt 11 — Breaches view, Users view, and the Audit log card

```
Build three components.

src/features/breaches/BreachesPage.tsx — reproduces viewBreaches() (lines
1101-1116):
  - "Breach log" card with an "Export CSV" ghost button (calls the
    exportBreachesCsv endpoint, or builds the CSV client-side matching the HTML
    logic at lines 1369-1378 and triggers a download).
  - Table: TIME, SHIPMENT, RULE (coloured), DETAIL, OUTCOME. Empty state when
    no breaches.
  - Below: AuditLog card.

src/features/users/UsersPage.tsx — reproduces viewUsers() (lines 1118-1139):
  - "Users & roles" card. Header shows admin count pill (warn when exactly 1).
  - When only one admin, show the warning banner.
  - Table: USERNAME, NAME, ROLE (pill), "Change role" link button.
  - "YOU" idle pill next to the current user's username.
  - Change role opens ChangeRoleDialog (below). The last-admin guard and the
    self-demotion confirm flow must be preserved.

src/features/users/dialogs/ChangeRoleDialog.tsx — reproduces dlgChangeRole()
(lines 807-867):
  - Last-admin blocked state (EmptyState inside the modal).
  - Role select with the hint text (Admin vs User explanation).
  - On submit: if changing own role to User, open a nested ConfirmDialog (danger)
    with the exact body copy from lines 854-860 before committing.
  - Calls changeRole mutation; updates the auth slice if it's the current user.

src/features/audit/AuditLog.tsx — reproduces auditCard() (lines 1141-1155):
  - Reusable card. Props: optional `limit` (default 8).
  - Table: TIME, USER, ACTION, TARGET, ROLE. Empty state.
  - Used by the Devices, Thresholds, Breaches, and Users pages.

Output all files.
```

---

## Prompt 12 — Demo/simulation bar and the tick loop

```
The prototype drives live data with a setInterval tick (coldline_prototype.html
lines 532-581) and a bottom-fixed demo bar (#simbar, lines 267-276). Port both.

src/features/demo/SimBar.tsx — bottom-fixed ink bar:
  - "DEMO CONTROLS" label.
  - "Force temperature excursion" button (warn) -> toggles S.forced on the
    selected shipment; label flips to "Stop forcing excursion".
  - "Toggle device offline" button (ghost).
  - "Pause" / "Resume" button (ghost).
  - Speed select: 1x (2000ms), 2.5x (800ms), 6x (300ms, default).
  - Right-aligned sim clock label "sim clock HH:MM".
  - Hidden until the user is logged in.

src/features/demo/simulationSlice.ts — a Redux slice (or a dedicated RTK Query
endpoint with polling) that holds: running, tickMs, clock, forcedShipmentId.
Implement a useEffect-driven tick loop in a <SimulationProvider/> component that:
  - Increments the sim clock by thresholds.interval each tick.
  - For each online shipment, applies the drift math from tick() (lines 535-545):
    random drift, forced drift (+0.85), relay cooling (-0.55), pull-to-seed.
    Clamp to the seed±range bounds.
  - Updates RH and shock with the same clamps.
  - Pushes the new temperature onto the series (cap 40).
  - Evaluates breach rules (lines 547-575): TEMP_MAX, TEMP_MIN, TEMP_RECOVERED,
    auto-engage relay on over-temp, hysteresis release, RH_MAX, SHOCK_MAX.
  - On breach, prepends to the breaches list and bumps the unread count.
  - Dispatches updates via RTK Query cache updates (updateQueryData) so every
    subscribed component re-renders without a refetch.

NOTE: If wiring a live simulation into RTK Query cache is too heavy for the
school project, you may instead keep a local simulationSlice that holds the
mutable state and have the list/detail pages subscribe to it via useSelector,
treating the RTK Query endpoints as the initial seed only. Document which
approach you took at the top of SimulationProvider.tsx.

Output SimBar.tsx, simulationSlice.ts, SimulationProvider.tsx, and any hook
exports (useSimulation, useSimClock). Wire SimBar into AppShell.
```

---

## Prompt 13 — Polish, responsive, and accessibility pass

```
Final pass over the whole app. Do not add features — only fix drift.

1. Responsive (coldline_prototype.html lines 187-208): at <960px width,
   - Sidebar collapses to a horizontal nav bar (flex-direction row, scroll-x).
   - KPI and tiles grids drop to 2 columns.
   - rowsplit and two-column grids collapse to single column.
   - Content padding shrinks to 16px; top bar to 14px/16px.
   - Table font drops to 12px; .hide-sm columns hidden.
   - Demo bar wraps; toasts span full width.
   Verify with the browser at 768px and 375px.

2. Accessibility:
   - All interactive elements are keyboard reachable; focus-visible outline
     uses steel colour (2px, offset 2px) matching line 28.
   - Modal focus trap works (Tab cycles within, Esc closes) — verify the trap
     logic in Modal.tsx handles the first/last focusable correctly.
   - Toast region has role="status" aria-live="polite".
   - Chart has the aria-label from Prompt 7.
   - Nav links that are admin-locked have aria-disabled="true".
   - prefers-reduced-motion disables all animations (Tailwind motion-safe /
     motion-reduce variants or a media query in index.css).

3. Visual diff: open the original coldline_prototype.html and the React app
   side by side. Check every screen (login, shipments, detail, devices,
   thresholds, breaches, users) for: colours, spacing, border radii, font
   weights, pill styles, table styling, banner styles, empty states. Fix any
   mismatch.

4. Type safety: ensure no `any` leaks; all RTK Query hooks are typed against
   the types in src/api/types.ts.

5. Run `npm run build` and fix every TypeScript error.

List every file you touched and a one-line summary of each change.
```

---

## Notes for the human running these prompts

- **Backend contract**: Prompt 2 assumes a Django REST API at `/api`. When the
  Django backend is ready, delete the `queryFn` fixture overrides and the
  `fetchBaseQuery` will hit the real endpoints. Match endpoint paths to the
  Django URLs (e.g. `/api/shipments/`, `/api/devices/`, `/api/breaches/`).
- **Auth**: The prototype has no real auth. When JWT lands, replace `authSlice`
  with a thunk that posts to `/api/auth/login`, stores the token, and
  `fetchBaseQuery` should inject the Bearer header via `prepareHeaders`.
- **Chart.js bundle size**: Use tree-shaken imports (register only the scales
  and elements you use) to keep the bundle reasonable.
- **Simulation**: If the school project connects to real Azure IoT Hub
  telemetry via the Django backend (WebSocket or polling), you can drop the
  SimulationProvider entirely and let RTK Query polling refresh the data.
- **Order matters**: Prompts 1-5 are foundational; 6-11 build the screens;
  12 adds the live simulation; 13 is the polish pass. Don't skip ahead — later
  prompts import components from earlier ones.
