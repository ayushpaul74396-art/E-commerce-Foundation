# StepStyle — Full-Stack Footwear E-Commerce Platform

[![Live Storefront](https://img.shields.io/badge/Live%20Storefront-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://e-commerce-foundation-ten.vercel.app)
[![Backend API](https://img.shields.io/badge/REST%20API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=000)](https://stepstyle-api-95g3.onrender.com/api/products)
[![Frontend](https://img.shields.io/badge/React%20%7C%20TypeScript-Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Database](https://img.shields.io/badge/Neon-PostgreSQL%20%7C%20Drizzle-00E599?style=for-the-badge&logo=postgresql&logoColor=000)](https://neon.tech/)
[![Auth](https://img.shields.io/badge/Auth-Clerk-6C47FF?style=for-the-badge&logo=clerk&logoColor=white)](https://clerk.com/)

A full-stack footwear e-commerce web application engineered as a **`pnpm` monorepo**. It pairs a **React + TypeScript + Vite** storefront with an **Express REST API**, **Neon PostgreSQL** via **Drizzle ORM**, **Clerk** authentication, and an **OpenAI-powered** shopping assistant—deployed end to end across Vercel and Render with seamless same-origin `/api/*` proxying.

> **Live Storefront:** [e-commerce-foundation-ten.vercel.app](https://e-commerce-foundation-ten.vercel.app)  
> **Live Products API:** [stepstyle-api-95g3.onrender.com/api/products](https://stepstyle-api-95g3.onrender.com/api/products)  
> *Cold-Start Notice: The backend runs on Render's free tier, which spins down after inactivity. The first request after an idle window may take **~50 seconds** to wake up before products render.*

---

## System Architecture

```text
User Browser (React + Vite + Tailwind + shadcn/ui)
        │
        ├──▶ Clerk SDK (Email & Google OAuth Session Management)
        │
        ▼
Vercel Edge (artifacts/shoe-store + vercel.json)
        │
        ├──▶ /(.*)          → Serves SPA (index.html)
        │
        └──▶ /api/:path*    → Proxies requests to Render Backend
                                       │
                                       ▼
                        Render Web Service (@workspace/api-server)
                        Express REST API + Drizzle ORM
                                       │
                     ┌─────────────────┴─────────────────┐
                     ▼                                   ▼
         Neon PostgreSQL (Pooled)                   OpenAI API
   (Products, Categories, Sellers,            (AI Shopping Assistant
      Reviews, Cart & Orders)                     Chat Route)
```

---

## Key Capabilities & Seeded Data

| Domain | Capabilities |
| :--- | :--- |
| **Product Catalog** | Pre-seeded with **17 footwear products** across **8 categories** and **4 sellers**, complete with base/final pricing, discount percentages, stock counts, highlights, and structured specifications. |
| **Authentication** | Consumer-grade sign-up and sign-in via Email and Google powered by **Clerk**, keeping secret verification strictly server-side. |
| **Shopping & Checkout** | Dedicated product detail views, customer ratings and reviews, persistent shopping cart, and PostgreSQL-backed order checkout. |
| **AI Shopping Assistant** | Integrated OpenAI chat route (`routes/chat.ts`) enabling interactive product discovery and customer support queries. |
| **Zero-CORS API Proxy** | Production `vercel.json` rewrites route `/api/*` cleanly from the Vercel domain to Render without exposing cross-origin friction. |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Monorepo Management** | `pnpm` Workspaces |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| **Backend** | Node.js (v20+), Express (`@workspace/api-server`) |
| **Database & ORM** | Neon PostgreSQL (pooled connection), Drizzle ORM |
| **Authentication** | Clerk |
| **AI Integration** | OpenAI API |
| **Deployment & Hosting** | Vercel (Frontend + Edge Proxy) & Render (Backend Web Service) |

---

## Project Structure

```text
E-commerce-Foundation/
├── artifacts/
│   ├── shoe-store/        # React + TypeScript + Vite frontend (deployed to Vercel)
│   │   ├── src/
│   │   └── vercel.json    # SPA fallback & /api proxy rewrites to Render
│   └── api-server/        # Express + Drizzle REST API (deployed to Render)
│       └── src/
├── pnpm-workspace.yaml    # Workspace package definitions
└── package.json           # Root monorepo scripts & tooling
```

---

## Environment Variables

Do **not** commit `.env` files to version control. Configure the following variables locally and in your hosting dashboards:

### Backend (Render / Local `.env`)

| Variable | Required | Description |
| :--- | :---: | :--- |
| `NODE_ENV` | Yes | Set to `production` on Render |
| `DATABASE_URL` | Yes | Pooled Neon PostgreSQL connection string (`postgresql://...`) |
| `CLERK_PUBLISHABLE_KEY` | Yes | Clerk Publishable Key (`pk_test_...` or `pk_live_...`) |
| `CLERK_SECRET_KEY` | Yes | Clerk Secret Key (`sk_test_...` or `sk_live_...`) — backend only |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | Yes | OpenAI API key (`sk-...`) used by the chat route |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | Yes | OpenAI API base URL (`https://api.openai.com/v1`) |

*(Do not manually set `PORT` on Render—Render injects it automatically.)*

### Frontend (Vercel)

| Variable | Type | Description |
| :--- | :---: | :--- |
| `VITE_CLERK_PUBLISHABLE_KEY` | **Config** | Clerk Publishable Key (`pk_test_...` or `pk_live_...`) exposed to Vite client builds |

---

## Local Development

### Prerequisites

- **Node.js** (v20+)
- **`pnpm`**
- A **Neon PostgreSQL** database, **Clerk** application, and **OpenAI** API key

### Setup Steps

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/ayushpaul74396-art/E-commerce-Foundation.git](https://github.com/ayushpaul74396-art/E-commerce-Foundation.git)
   cd E-commerce-Foundation
   ```

2. **Install all workspace dependencies:**
   ```bash
   pnpm install
   ```

3. **Configure environment variables:**
   Create a `.env` file in the repository root using the backend and frontend keys listed above.

4. **Build and start the Express API server:**
   ```bash
   pnpm --filter @workspace/api-server run build
   pnpm --filter @workspace/api-server run start
   ```

5. **Run the storefront dev server (in a second terminal):**
   ```bash
   pnpm --filter @workspace/shoe-store run dev
   ```

---

## Deployment Architecture

### 1. Backend on Render
- Deployed as a **Node Web Service** targeting `@workspace/api-server` with start command `pnpm --filter @workspace/api-server run start`.
- Connects directly to Neon PostgreSQL via the pooled `DATABASE_URL` and enforces server-side Clerk and OpenAI credentials.

### 2. Frontend on Vercel
- Deployed from `artifacts/shoe-store` with `VITE_CLERK_PUBLISHABLE_KEY` saved as a **Config** environment variable.
- Uses `artifacts/shoe-store/vercel.json` to proxy API traffic to Render while preserving client-side SPA routing:

```json
{
  "$schema": "[https://openapi.vercel.sh/vercel.json](https://openapi.vercel.sh/vercel.json)",
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "[https://stepstyle-api-95g3.onrender.com/api/:path](https://stepstyle-api-95g3.onrender.com/api/:path)*"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

---

## Design Decisions & Scope Limitations

- **Split-Host Monorepo Deployment:** Keeps static asset delivery fast on Vercel's global edge while running the persistent Express/Drizzle API on Render without refactoring into serverless functions.
- **Render Free-Tier Cold Starts:** Idle containers spin down after inactivity, causing a ~50-second initial wake-up delay on the first API request.
- **Clerk Development Instance:** Uses Clerk development keys (`pk_test_` / `sk_test_`) suitable for portfolio demonstration; transitioning to live public traffic only requires switching to a Clerk production instance with a custom domain.
- **OpenAI API Quota:** Chat responses require active prepaid billing credits on the connected OpenAI API account.

---

## Author

**Ayush Paul** — [GitHub](https://github.com/ayushpaul74396-art)
