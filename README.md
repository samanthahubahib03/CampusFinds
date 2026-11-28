# CampusFinds

A web-based Lost and Found Management System for Cebu Technological University (CTU).

CampusFinds lets students report, browse, search, claim, and manage lost/found items. Admins can manage accounts, deactivate users, and moderate all item records.

## Tech Stack

- **Frontend:** React 19, Vite 8, React Router 7, CSS
- **Backend:** Express 5, Sequelize 6
- **Database:** PostgreSQL
- **Auth:** Login token stored in `localStorage`; scrypt password hashes
- **Icons:** Inline SVG (Lucide React is also installed)

## Features

- Landing page and login
- Feed with search, category filters, and item details
- Report lost/found items with image upload
- Claim workflow with claimant details and proof photo
- Admin dashboard for all items
- Admin Accounts page with add user, view details, and activate/deactivate
- Profile page for every signed-in user to edit name, email, and password

## Prerequisites

Install these before starting:

- [Node.js](https://nodejs.org/) 20+ recommended (includes npm)
- [PostgreSQL](https://www.postgresql.org/download/)
- [Git](https://git-scm.com/)
- A code editor such as [Visual Studio Code](https://code.visualstudio.com/)

Check your installation:

```bash
node -v
npm -v
psql --version
```

## 1. Clone and open the project

```bash
git clone https://github.com/samanthahubahib03/CampusFinds.git
cd CampusFinds
```

There is no root `package.json`. Install and run the `server` and `client` folders separately.

## 2. Create the PostgreSQL database

Using `psql`:

```bash
psql -U postgres -c "CREATE DATABASE campusfinds;"
```

You can use any database name as long as `DB_NAME` in `server/.env` matches it.

### Restore an existing database from a classmate

Use this instead of steps 4 and 6 if your classmate gives you a database dump with the tables and data already included.

Ask them for either:

- a plain SQL dump, usually `campusfinds.sql`
- a custom dump, usually `campusfinds.dump` or `campusfinds.backup`

Close the backend before restoring, then drop and recreate the local database:

```bash
psql -U postgres -c "DROP DATABASE IF EXISTS campusfinds;"
psql -U postgres -c "CREATE DATABASE campusfinds;"
```

Restore a plain `.sql` dump:

```bash
psql -U postgres -d campusfinds -f "C:\path\to\campusfinds.sql"
```

Restore a custom `.dump` / `.backup` file:

```bash
pg_restore -U postgres -d campusfinds "C:\path\to\campusfinds.dump"
```

Verify the restored tables:

```bash
psql -U postgres -d campusfinds -c "\dt"
```

After restoring:

- Skip step 4 (create tables) and step 6 (seed), because the dump already contains them.
- Update `DB_NAME`, `DB_USER`, and `DB_PASSWORD` in `server/.env` if the restored database uses different credentials.
- Use the accounts and passwords from your classmate's database. Do not copy their `.env`; create your own local one.
- If you get permission or owner errors, ask for a dump without owner information or restore it using the same PostgreSQL role that owns the dump.

## 3. Configure environment variables

Create `server/.env`:

```env
DB_NAME=campusfinds
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_HOST=localhost
DB_PORT=5432
PORT=5000
```

`server/.env` is gitignored. Do not commit it.

Optional: create `client/.env` only if your backend is not on the default URL:

```env
VITE_API_URL=http://localhost:5000
```

If omitted, the frontend uses `http://localhost:5000`.

## 4. Create the tables

The project has no migration runner and does not auto-create tables, so run this once in your database:

```sql
CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  id_num VARCHAR(30) NOT NULL UNIQUE,
  email VARCHAR(100) UNIQUE,
  password_hash TEXT,
  role VARCHAR(10) NOT NULL DEFAULT 'Student',
  status VARCHAR(10) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS items (
  item_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(user_id),
  poster_name VARCHAR(100) NOT NULL,
  title VARCHAR(100) NOT NULL,
  report_type VARCHAR(10) NOT NULL,
  category VARCHAR(50) NOT NULL,
  location VARCHAR(100) NOT NULL,
  description TEXT,
  contact_info VARCHAR(100) NOT NULL,
  image_data TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'Unclaimed',
  claimed_by VARCHAR(100),
  claimed_contact VARCHAR(100),
  claim_notes TEXT,
  claim_photo TEXT,
  claimed_at TIMESTAMP,
  released_by VARCHAR(100),
  released_by_id INTEGER,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

If the tables already exist, skip this step.

## 5. Install dependencies

Terminal 1:

```bash
cd server
npm install
```

Terminal 2:

```bash
cd client
npm install
```

## 6. Seed the database

From the `server` folder:

```bash
npm run seed
```

This inserts the sample users and items using `findOrCreate`, so it is safe to rerun. It does **not** overwrite passwords that were changed later through the Profile page.

### Seed accounts

| ID Number | Name | Role | Password |
| --- | --- | --- | --- |
| `CTU-002` | Juan Dela Cruz | Student | `password123` |
| `CTU-003` | Maria Santos | Student | `password123` |
| `CTU-004` | Paolo Reyes | Student | `password123` |
| `CTU-ADMIN` | Campus Security Office | Admin | `admin123` |

Accounts created from the Admin Accounts page use the temporary password `pass123`. Users can change it from **Profile**.

Passwords are stored as scrypt hashes in `users.password_hash`. The original password cannot be read back from the database.

## 7. Run the project

Start the backend from `server`:

```bash
npm run dev
```

Backend URL: `http://localhost:5000`  
Health check: `http://localhost:5000/api/health`

Start the frontend from `client`:

```bash
npm run dev
```

Frontend URL: `http://localhost:5173`

Open `http://localhost:5173`, go to Login, and sign in with one of the accounts above.

## Build and checks

From `client`:

```bash
npm run lint
npm run build
npm run preview
```

From `server`:

```bash
npm start
```

`npm start` runs the backend without auto-reload. Use `npm run dev` while developing.

## Main routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page |
| `/login` | Public | Sign in |
| `/feed` | Signed-in users | Item feed |
| `/items/:id` | Signed-in users | Item details and claim |
| `/profile` | Signed-in users | Edit name, email, and password |
| `/admin` | Admin only | Item management dashboard |
| `/accounts` | Admin only | User management |

## API endpoints

All responses are JSON. Protected routes require `Authorization: Bearer <token>`, where `<token>` is returned by `POST /api/login`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/login` | Public | Sign in and receive token |
| `PUT` | `/api/profile` | Signed-in | Update own name/email/password |
| `GET` | `/api/users` | Admin | List users |
| `POST` | `/api/users` | Admin | Create user |
| `PUT` | `/api/users/:id/status` | Admin | Activate/deactivate user |
| `GET` | `/api/items` | Public | List items |
| `GET` | `/api/items/:id` | Public | Get one item |
| `POST` | `/api/items` | Public | Create item |
| `PUT` | `/api/items/:id` | Public | Update item |
| `DELETE` | `/api/items/:id` | Public | Delete item |

Example login request:

```powershell
Invoke-RestMethod -Method Post -Uri 'http://localhost:5000/api/login' `
  -Body (@{ id_num='CTU-002'; password='password123' } | ConvertTo-Json) `
  -ContentType 'application/json'
```

## Project structure

```text
CampusFinds/
├── client/
│   ├── public/                 # Static files
│   ├── src/
│   │   ├── assets/             # Images and imported assets
│   │   ├── components/         # Reusable UI components
│   │   ├── context/            # Auth and item state providers
│   │   ├── pages/              # Route-level pages
│   │   ├── utils/              # Helper functions
│   │   ├── App.jsx             # Routes and protected routes
│   │   ├── config.js           # API base URL and school info
│   │   ├── index.css           # Global styles
│   │   └── main.jsx            # React entry point
│   ├── .env                    # Optional client config (gitignored)
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/db.js            # Sequelize PostgreSQL connection
│   ├── models/                 # User and Item models
│   ├── routes/                 # Auth and item routes
│   ├── scripts/seed.js         # Sample data seeder
│   ├── utils/password.js       # Hashing and verification helpers
│   ├── .env                    # Required server config (gitignored)
│   ├── index.js                # Express app entry point
│   └── package.json
├── .gitignore
└── README.md
```

## Troubleshooting

- **`DB connection failed`:** PostgreSQL is not running or `server/.env` values are wrong.
- **`Relation "users" does not exist`:** create the tables from step 4, then rerun `npm run seed`.
- **`ECONNREFUSED` in the browser:** backend is not running on port 5000, or `VITE_API_URL` points elsewhere.
- **`401` after restarting the backend:** sign in again. Login sessions are stored in memory and reset on restart.
- **Seed password does not work:** the user likely changed it in Profile; the seeder does not overwrite existing passwords.
- **Port already in use:** stop the existing process or change `PORT` in `server/.env`.

## Development notes

- Keep page-level views in `client/src/pages`, reusable UI in `client/src/components`, shared state in `client/src/context`, and helpers in `client/src/utils`.
- Never store plaintext passwords or commit `.env` files.
- Run `npm run lint` and `npm run build` in `client` before submitting changes.

## Contributing

1. Create a separate branch for your changes.
2. Make and test your changes locally.
3. Run lint and build.
4. Commit with a clear message.
5. Push your branch and open a pull request.

---

**CampusFinds** — Bringing Lost and Found Services Together at CTU.
