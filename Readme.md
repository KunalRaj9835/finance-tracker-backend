# 💰 Finance Tracker

A full-stack personal finance management application with role-based access control, Redis caching, interactive analytics, and a modern dark UI.

---

## 🖥️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, React 18 |
| Backend | Node.js, Express.js |
| Database | PostgreSQL via Supabase |
| Cache | Redis via Upstash |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| Security | Helmet.js, express-rate-limit |
| API Docs | Swagger UI (swagger-ui-express) |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works)
- An [Upstash](https://upstash.com) Redis database (free tier works)

### 1. Clone the repository

```bash
git clone https://github.com/your-username/finance-tracker.git
cd finance-tracker
```

### 2. Install dependencies

```bash
# Backend
cd finance-tracker-backend
npm install

# Frontend
cd ../finance-tracker-frontend
npm install
```

### 3. Configure environment variables

**Backend** — create `finance-tracker-backend/.env`:

```env
PORT=3000
JWT_SECRET=your_super_secret_jwt_key

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key

# Upstash Redis
UPSTASH_REDIS_REST_URL=https://your-redis.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_upstash_token
```

**Frontend** — create `finance-tracker-frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### 4. Set up the database

Run the following SQL in your Supabase SQL editor:

```sql
-- Users
create table usersf (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  password text not null,
  role text not null default 'user' check (role in ('admin', 'user', 'read-only')),
  created_at timestamptz default now()
);

-- Categories
create table categoriesf (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

insert into categoriesf (id, name) values
  ('2894d962-fbe4-41ed-bb27-35d5a1ab6fac', 'Food'),
  ('8c2089c2-9d83-41ea-8e76-5b1357041f90', 'Transport'),
  ('a2d1ae71-5e7f-4453-b43f-935351793f30', 'Entertainment'),
  ('323e1412-8617-415a-adea-13d5ac29830a', 'Shopping'),
  ('c6d13f23-557b-4976-a20d-ef66dacd429c', 'Bills'),
  ('eaffe1b1-9340-46e7-a476-0b6c1fe7d8f8', 'Salary');

-- Transactions
create table transactionsf (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references usersf(id) on delete cascade,
  category_id uuid references categoriesf(id),
  amount numeric not null,
  type text not null check (type in ('income', 'expense')),
  description text,
  created_at timestamptz default now()
);
```

### 5. Run the application

```bash
# Terminal 1 — Backend
cd finance-tracker-backend
npm run dev
# Server starts on http://localhost:3000

# Terminal 2 — Frontend
cd finance-tracker-frontend
npm run dev
# App starts on http://localhost:3001
```

---

## 🔑 Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.com | admin123 |
| User | user@demo.com | user123 |
| Read-only | readonly@demo.com | readonly123 |

---

## 📁 Project Structure

```
finance-tracker/
├── finance-tracker-backend/
│   └── src/
│       ├── config/
│       │   ├── database.js          # Supabase client
│       │   └── redis.js             # Upstash Redis + cache helpers
│       ├── controllers/
│       │   ├── authController.js    # register, login
│       │   ├── transactionController.js
│       │   ├── categoryController.js
│       │   ├── analyticsController.js
│       │   └── userController.js
│       ├── middleware/
│       │   ├── auth.js              # verifyToken, allowRoles
│       │   ├── rateLimiter.js       # auth / transaction / analytics limiters
│       │   ├── security.js          # helmet
│       │   └── validate.js          # express-validator helper
│       ├── routes/
│       │   ├── auth.js
│       │   ├── transactions.js
│       │   ├── analytics.js
│       │   └── index.js
│       ├── swagger.js               # OpenAPI 3.0 spec
│       └── server.js
│
└── finance-tracker-frontend/
    └── src/
        ├── app/
        │   ├── dashboard/page.tsx   # lazy-loads Dashboard component
        │   ├── admin/page.tsx       # lazy-loads AdminDashboard component
        │   └── login/page.tsx
        ├── components/
        │   ├── Dashboard.tsx        # main dashboard + virtual scroll
        │   ├── AdminDashboard.tsx   # admin user management panel
        │   ├── VirtualList.tsx      # virtual scroller (renders visible rows only)
        │   ├── LoadingSkeleton.tsx  # fallback for Dashboard lazy load
        │   └── AdminLoadingSkeleton.tsx
        ├── context/
        │   └── AuthContext.tsx      # useAuth, login, logout, JWT storage
        └── services/
            └── api.ts               # axios instance with auth interceptor
```

---

## 🔐 Role-Based Access Control

| Feature | Admin | User | Read-only |
|---|:---:|:---:|:---:|
| View own transactions | ✅ | ✅ | ✅ |
| Add / edit / delete transactions | ✅ | ✅ | ❌ |
| View analytics dashboard | ✅ | ✅ | ✅ |
| Manage any user's transactions | ✅ | ❌ | ❌ |
| View all users (admin panel) | ✅ | ❌ | ✅ |
| Edit / delete users | ✅ | ❌ | ❌ |

RBAC is enforced at two layers:
- **Backend** — `allowRoles(...roles)` middleware on every route
- **Frontend** — conditional rendering based on `user.role` from JWT

---

## ⚡ Redis Caching

All caching uses [Upstash Redis](https://upstash.com) (serverless, HTTP-based).

| Cache Key | TTL | Invalidated by |
|---|---|---|
| `transactions_{userId}` | 5 min | add / update / delete transaction |
| `analytics_{userId}` | 15 min | add / update / delete transaction |
| `categories_v3` | 1 hour | never (static data) |

Cache invalidation always targets the **transaction owner's** cache key, not the requester's — so admin edits correctly bust the affected user's cache.

---

## 🛡️ Rate Limiting

| Endpoint group | Limit |
|---|---|
| `POST /api/auth/*` | 5 requests / 15 minutes |
| `POST/PUT/DELETE /api/transactions` | 100 requests / hour |
| `GET /api/analytics` | 50 requests / hour |

---

## 📊 API Documentation

Swagger UI is available at:

```
http://localhost:3000/api-docs
```

All endpoints are documented with request bodies, response schemas, auth requirements, and role restrictions. Use the **Authorize** button to paste your JWT and test endpoints directly in the browser.

---

## 🧩 Frontend Features

### Lazy Loading
Pages use `next/dynamic` (Next.js equivalent of `React.lazy + Suspense`) so the Dashboard and Admin bundles are only downloaded when the user navigates to those routes. A matching skeleton screen is shown during load.

### Virtual Scrolling
The transaction list automatically switches rendering modes:
- **≤ 30 results** → standard DOM rendering
- **> 30 results** → `VirtualList` component (only visible rows + 5-row overscan buffer are in the DOM)

This keeps the page fast even with hundreds of transactions.

### React Hooks Used
- `useContext` — global auth state via `AuthContext`
- `useMemo` — totals, category aggregations, monthly/yearly chart data, filtered list
- `useCallback` — `fetchData`, `openEdit`, `deleteTx`, `renderTxRow` (prevents VirtualList re-renders)
- `useState` / `useEffect` — loading, pagination, modal, form state

---

## 📝 License

MIT