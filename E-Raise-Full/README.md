# E-Raise — Transparent Crowdfunding Platform

E-Raise lets verified organizations run fundraising campaigns with transparent,
admin-verified donations. See **HOW-TO-RUN.md** for setup instructions.

## Project structure

```
E-Raise-Full/
├── backend/                    Flask API (Python) + MySQL
│   ├── app.py                  App factory + entrypoint
│   ├── config.py                Central configuration (incl. MySQL connection settings)
│   ├── extensions.py            MySQL connection + schema (auto-creates the `eraise` database)
│   ├── models/                  Data access layer (one file per table group)
│   │   ├── org.py
│   │   ├── campaign.py
│   │   ├── payment.py
│   │   └── super_admin.py
│   ├── routes/                  HTTP endpoints (Flask blueprints)
│   │   ├── auth_routes.py       signup / login / logout / me
│   │   ├── campaign_routes.py   campaign CRUD + photo upload
│   │   ├── payment_routes.py    verification codes + donation flow
│   │   └── admin_routes.py      super admin (org approval) panel
│   ├── utils/                   Security, decorators, file upload helpers
│   └── uploads/                 Uploaded campaign photos & registration certificates
│
└── frontend/                    React (Vite)
    └── src/
        ├── api/                 One module per API area (auth, campaigns, payments, superAdmin)
        ├── components/          Reusable UI (Navbar, Footer, CampaignCard, DonateModal…)
        ├── context/              AuthContext, CampaignContext, SuperAdminContext
        ├── pages/                Route-level pages
        └── data/                 Static reference data only (categories, marketing stats)
```

## Key features

1. **Organization accounts** register with mandatory verification info (owner's
   national ID / citizenship number, company registration number, and an
   uploaded registration certificate) and start in **Pending Verification**.
2. **Super Admin panel** (platform owner) reviews pending organizations and
   approves or rejects them. Only approved organizations can log in or publish
   campaigns, and only their campaigns are ever shown publicly — there is no
   sample/dummy campaign data.
3. **Campaign photos** are real uploaded files, not URLs, stored under
   `backend/uploads/campaigns` and served back to the frontend.
4. **Remark-based payment verification**: instead of typing a free-text remark,
   each donor is given a unique system-generated code to paste into their
   mobile banking app. The organization's admin cross-checks that code against
   their real bank statement before marking a donation Verified.
5. **Login redirect**: an approved organization is sent straight to its
   dashboard after logging in.

## Security notes for production use

- Change `ERAISE_SECRET_KEY` and the default super admin password before
  deploying (see HOW-TO-RUN.md).
- Set `ERAISE_MYSQL_PASSWORD` (and other `ERAISE_MYSQL_*` variables) to match
  your real MySQL credentials rather than relying on the empty-password default.
- Local file storage for uploads is fine for a single small deployment; swap in
  object storage (S3, etc.) for anything at scale.
- Passwords are stored as salted SHA-256 hashes; consider bcrypt/argon2 for a
  production-grade deployment.
