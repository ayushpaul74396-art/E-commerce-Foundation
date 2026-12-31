# StepStyle — Full-Stack Footwear E-Commerce Platform

StepStyle is a full-stack footwear e-commerce web application built as a `pnpm` monorepo. It features a React + Vite storefront, an Express REST API, a Neon PostgreSQL database managed with Drizzle ORM, Clerk authentication, and an OpenAI-powered shopping assistant.

## Live Deployment

* **Storefront (Vercel):** [https://e-commerce-foundation-ten.vercel.app](https://e-commerce-foundation-ten.vercel.app)
* **Backend API (Render):** [https://stepstyle-api-95g3.onrender.com/api/products](https://stepstyle-api-95g3.onrender.com/api/products)

> **Note:** The backend runs on Render's free tier, which spins down after periods of inactivity. On the first visit after a cold start, initial API requests may take ~50 seconds to wake up before products load.

---

## Features

* **Product Catalog & Filtering:** Pre-seeded with 17 footwear products across 8 categories and 4 sellers, including pricing, discounts, stock tracking, highlights, and specifications.
* **Authentication:** Secure sign-up and sign-in with Email and Google powered by Clerk.
* **Shopping Experience:** Product detail pages, ratings and reviews, shopping cart management, and order checkout backed by PostgreSQL.
* **AI Shopping Assistant:** Integrated OpenAI chat endpoint for product assistance and customer queries.
* **Production API Proxy:** Seamless `/api/*` routing from Vercel to Render via `vercel.json` rewrites.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Monorepo** | `pnpm` Workspaces |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| **Backend** | Node.js, Express (`@workspace/api-server`) |
| **Database & ORM** | Neon PostgreSQL (pooled), Drizzle ORM |
| **Authentication** | Clerk |
| **AI Integration** | OpenAI API |
| **Hosting** | Vercel (Frontend) & Render (Backend Web Service) |

---

## Project Structure

```text
E-commerce-Foundation/
├── artifacts/
│   ├── shoe-store/        # React + Vite frontend (deployed to Vercel)
│   │   ├── src/
│   │   └── vercel.json    # SPA fallback & /api proxy rewrites to Render
│   └── api-server/        # Express + Drizzle backend (deployed to Render)
│       └── src/
├── pnpm-workspace.yaml
└── package.json
```

---

## Environment Variables

Do not commit `.env` files to version control. Configure the following variables locally and in your deployment dashboards:

### Backend (Render / Local `.env`)

| Variable | Description |
| :--- | :--- |
| `NODE_ENV` | Set to `production` on Render |
| `DATABASE_URL` | Pooled Neon PostgreSQL connection string (`postgresql://...`) |
| `CLERK_PUBLISHABLE_KEY` | Clerk Publishable Key (`pk_test_...` or `pk_live_...`) |
| `CLERK_SECRET_KEY` | Clerk Secret Key (`sk_test_...` or `sk_live_...`) |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | OpenAI API key (`sk-...`) for the AI chat route |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | OpenAI API base URL (`https://api.openai.com/v1`) |

### Frontend (Vercel)

| Variable | Description |
| :--- | :--- |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk Publishable Key (`pk_test_...` or `pk_live_...`) |

---

## Local Development

### Prerequisites

* Node.js (v20+)
* `pnpm`
* A Neon PostgreSQL database and Clerk application

### Setup Steps

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/ayushpaul74396-art/E-commerce-Foundation.git](https://github.com/ayushpaul74396-art/E-commerce-Foundation.git)
   cd E-commerce-Foundation
   ```

2. **Install workspace dependencies:**
   ```bash
   pnpm install
   ```

3. **Configure environment variables:**
   Create a `.env` file in the project root with the backend and frontend variables listed above.

4. **Build and start the API server:**
   ```bash
   pnpm --filter @workspace/api-server run build
   pnpm --filter @workspace/api-server run start
   ```

5. **Run the frontend locally:**
   ```bash
   pnpm --filter @workspace/shoe-store run dev
   ```

---

## Deployment Architecture

1. **Backend on Render:** Deployed as a Node Web Service running `pnpm --filter @workspace/api-server run start` with all database, Clerk, and OpenAI environment variables configured.
2. **Frontend on Vercel:** Deployed from `artifacts/shoe-store` with `VITE_CLERK_PUBLISHABLE_KEY` set as a Config variable and `vercel.json` forwarding `/api/:path*` requests to the Render backend.

---

## Author

**Ayush Paul** — [GitHub](https://github.com/ayushpaul74396-art)