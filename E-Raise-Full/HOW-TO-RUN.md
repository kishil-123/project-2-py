# How to Run E-Raise

The project has two parts that must both be running at the same time:
a **Flask backend** (API + MySQL database + file storage) and a **React frontend**.

## Step 0 — Set up MySQL (one-time)

You need a MySQL server running locally (MySQL Community Server, XAMPP, WAMP,
or similar all work). By default the app connects as:

- host: `localhost`, port: `3306`
- user: `root`, password: *(empty)*
- database: `eraise` (created automatically on first run — you don't need to create it yourself)

If your MySQL setup uses a different user/password/host, set these environment
variables before starting the backend (PowerShell shown, use `export` on
Mac/Linux):

```powershell
$env:ERAISE_MYSQL_HOST     = "localhost"
$env:ERAISE_MYSQL_PORT     = "3306"
$env:ERAISE_MYSQL_USER     = "root"
$env:ERAISE_MYSQL_PASSWORD = "your-mysql-password"
$env:ERAISE_MYSQL_DATABASE = "eraise"
```

## Step 1 — Start the Backend (Flask)

```
cd backend
pip install -r requirements.txt
python app.py
```

You should see something like:

```
🔑 Seeded default super admin — username: 'superadmin' password: 'ChangeMe123!' (change this immediately)
✅ E-Raise Flask backend running at http://localhost:5000
```

**Write down that super admin password** — you'll need it in Step 3. Keep this terminal open.

If you instead see a MySQL connection error, double-check your MySQL server is
running and the credentials in Step 0 match your setup.

## Step 2 — Start the Frontend (React)

Open a **second** terminal:

```
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

## Step 3 — Approve your first organization

New organizations can register at `/org-login` → "Register Organization", but their
account sits in **Pending Verification** until approved. To approve one:

1. Go to `http://localhost:5173/super-admin/login`
2. Log in with the super admin username/password printed in Step 1
   (default `superadmin` / `ChangeMe123!` unless you set the
   `ERAISE_SUPERADMIN_USER` / `ERAISE_SUPERADMIN_PASSWORD` environment variables)
3. Open the **Pending Verification** tab, review the organization's national ID,
   company registration number and uploaded certificate, then click **Approve**.
4. The organization can now log in at `/org-login` and will be redirected straight
   to their dashboard.

A link to the super admin login is also tucked into the site footer ("Platform Owner Login").

## What's new in this version

- **Clean folder structure** — backend split into `config/extensions/models/routes/utils`,
  frontend split into `api/components/context/pages`.
- **MySQL database** — all data (organizations, campaigns, donations, pending
  payments, super admins) lives in a MySQL database, created automatically on
  first run.
- **Real campaign photos** — organizations upload an actual photo file per campaign
  (stored under `backend/uploads/campaigns`, served at `/uploads/campaigns/...`).
- **No sample data** — the campaign feed only ever shows campaigns created by
  registered, **approved** organizations. There is no seeded dummy data.
- **System-generated payment remarks** — donors no longer type a free-text remark.
  E-Raise generates a unique code (e.g. `ER-7K2XQ9`) which the donor pastes into
  their mobile banking app's remark field; the org admin cross-checks that code
  against their real bank statement to verify each donation.
- **Login/registration redirect** — after logging in, an approved organization is
  taken straight to `/dashboard`.
- **Mandatory verification fields at signup** — owner's national ID / citizenship
  number, company registration number, and an uploaded registration certificate
  are all required to register.
- **Super Admin panel** (`/super-admin`) — every new organization starts in
  "Pending Verification"; only the platform owner (super admin) can approve or
  reject an account. Rejected/pending organizations cannot log in or publish
  campaigns.

## Changing the default super admin password

Set environment variables before first starting the backend:

```powershell
$env:ERAISE_SUPERADMIN_USER     = "youradmin"
$env:ERAISE_SUPERADMIN_PASSWORD = "a-strong-password"
python app.py
```

(This only takes effect the very first time the `super_admins` table is seeded —
drop the `eraise` MySQL database, or just `DELETE FROM super_admins;` in it, to
re-seed if you already ran the app once.)

## Individual (donor) accounts

Anyone can create a free individual account at `/donor-login` to start a
personal fundraiser — no approval needed, active immediately. Individual
campaigns are capped at Rs 500,000 by default. If someone needs to raise more,
they see a message with contact details (phone and address) for the platform
administration; a super admin can then raise that person's limit from the
**Individual Accounts** tab in `/super-admin`.

## Organization subscription plans

Organizations choose a plan when registering — **Annual** (Rs 12,999/year) or
**Semi-Annual** (Rs 7,999/6 months) — and pay it the same way donations are
verified: a unique reference code is generated, the organization transfers the
amount to the platform's bank account using that code as the remark, and the
super admin cross-checks it against their bank statement before approving.
The platform's bank details are set in `backend/config.py`
(`PLATFORM_BANK_NAME`, `PLATFORM_ACCOUNT_HOLDER`, `PLATFORM_ACCOUNT_NUMBER`).
Approving an organization also activates their subscription and sets its
expiry date based on the chosen plan.

## Campaign reports

Anyone browsing campaigns can flag one for review using the three-dot menu on
its campaign card (top-right of the photo) — no login required. Reports go to
the **Campaign Reports** tab in `/super-admin`, where they can be marked
Reviewed or Dismissed.

## Campaign report PDFs

Organizations and individuals can upload a progress/financial report PDF for
their own campaigns from their dashboard (or the "My Projects" section) —
donors then see a "View uploaded report" link on that campaign's page.

## Troubleshooting

- **`Access denied for user 'root'@'localhost'`** — your MySQL root password
  doesn't match. Set `ERAISE_MYSQL_PASSWORD` (Step 0) to the correct one.
- **`Can't connect to MySQL server`** — your MySQL server isn't running. Start
  it (via XAMPP/WAMP control panel, `services.msc` on Windows, or
  `sudo service mysql start` on Linux).
- **`ModuleNotFoundError: No module named 'mysql'`** — run
  `pip install -r requirements.txt` again inside the `backend` folder.

