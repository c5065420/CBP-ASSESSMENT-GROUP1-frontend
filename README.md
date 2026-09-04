# Coldline Dashboard

Cold-chain shipment monitoring dashboard. React + Vite + Redux Toolkit (RTK Query) + Tailwind.

## Backend

This frontend talks to the [Coldchain_Backend](https://github.com/c5054476/Coldchain_Backend) Django API. Clone it as a sibling folder (or wherever you like) and point `VITE_API_BASE_URL` at it — see [Environment variables](#environment-variables).

**What's wired to the real backend today:** sign-in and the fleet-band thresholds page.
**What's still running on mock data:** shipments, devices, users/roles, audit log, breach list, and cooling/buzzer controls. The backend currently has no shipment/device/user/audit model — those pages will move off mock data once (if) it grows one.

## Setup

```bash
npm install
cp .env.example .env.local   # edit VITE_API_BASE_URL if your backend isn't on 127.0.0.1:8000
npm run dev
```

Runs at `http://localhost:5173`.

### Running the backend

From the Django repo:

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows; use `source .venv/bin/activate` on macOS/Linux
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser  # creates the account you'll sign in with
python manage.py runserver        # http://127.0.0.1:8000
```

The backend must have `CORS_ALLOWED_ORIGINS` including `http://localhost:5173` (already the case in dev — see `coldchainapp/settings.py`) or the browser will block requests.

## Environment variables

| Variable            | Purpose                                                             | Default                 |
| ------------------- | ------------------------------------------------------------------- | ----------------------- |
| `VITE_API_BASE_URL` | Base URL of the Django backend, no trailing slash, no `/api` suffix | `http://127.0.0.1:8000` |

Copy `.env.example` to `.env.local` (gitignored) and adjust as needed.

## Sign-in

Sign-in posts to `POST /api/auth/login/` on the backend and stores the returned token in `localStorage`. There's no self-registration — create an account with `python manage.py createsuperuser` (Admin) or via Django admin (`/admin/`) assigning the "Admin" or "Normal User" group, then sign in with those credentials here.

## Scripts

| Command            | What it does                                   |
| ------------------ | ---------------------------------------------- |
| `npm run dev`      | Start the Vite dev server                      |
| `npm run build`    | Type-check (`tsc -b`) and build for production |
| `npm run preview`  | Preview the production build                   |
| `npm run lint`     | Run Oxlint                                     |
| `npm run test:e2e` | Run Playwright end-to-end tests                |
