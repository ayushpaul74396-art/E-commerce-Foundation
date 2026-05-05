# StepStyle — Shoe E-Commerce Store

## Overview

Full-featured Myntra/Flipkart-inspired shoe e-commerce platform built as a pnpm monorepo.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind v4 (artifact: `shoe-store`, preview path: `/`)
- **Backend**: Express 5 (artifact: `api-server`, preview path: `/api`)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec → React Query hooks)
- **Auth**: Clerk (email + Google sign-in)
- **Primary color**: `#ff3f6c` (hsl 346 100% 62%)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed the database with sample products

## Database Schema

Tables: `categories`, `sellers`, `products`, `productVariants`, `users`, `reviews`, `addresses`, `cartItems`, `wishlistItems`, `orders`, `orderItems`, `chatSessions`, `chatMessages`

## Frontend Pages

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | `HomePage` | Hero carousel, category pills, product rails |
| `/shop` | `ShopPage` | Full product grid with sidebar filters |
| `/category/:slug` | `ShopPage` | Category-filtered shop page |
| `/product/:id` | `ProductDetailPage` | Full product detail, variants, reviews |
| `/cart` | `CartPage` | Shopping bag with quantity controls |
| `/wishlist` | `WishlistPage` | Saved items grid |
| `/checkout` | `CheckoutPage` | 3-step checkout (address, payment, summary) |
| `/orders` | `OrdersPage` | Order history list |
| `/order/:id` | `OrderDetailPage` | Order detail with timeline |
| `/admin` | `AdminDashboard` | Stats + revenue chart |
| `/admin/products` | `AdminProductsPage` | Product management table |
| `/admin/orders` | `AdminOrdersPage` | Order management with status update |
| `/admin/users` | `AdminUsersPage` | User list |
| `/sign-in`, `/sign-up` | Clerk components | Auth pages |

## API Routes

All routes are prefixed with `/api`:
- `GET /products` — list with filters (category, brand, price, size, discount, rating, search, sort)
- `GET /products/:id` — product detail
- `GET /products/:id/similar` — similar products
- `GET /products/trending` — trending products
- `GET /products/deals` — deal products
- `GET /categories` — all categories
- `GET /cart`, `POST /cart/items`, `PUT /cart/items/:id`, `DELETE /cart/items/:id`, `DELETE /cart`
- `GET /wishlist`, `POST /wishlist`, `DELETE /wishlist/:productId`
- `GET /orders`, `POST /orders`, `GET /orders/:id`
- `GET /addresses`, `POST /addresses`
- `GET /products/:id/reviews`, `POST /products/:id/reviews`
- `POST /chat` — SSE streaming AI assistant
- `GET /chat/history` — chat history
- `GET /admin/stats` — admin statistics
- `GET /admin/products`, `DELETE /admin/products/:id`
- `GET /admin/orders`, `PUT /admin/orders/:id/status`
- `GET /admin/users`

## Key Files

- `artifacts/shoe-store/src/App.tsx` — root app with all routes
- `artifacts/shoe-store/src/components/layout/` — Layout, Navbar, MobileNav
- `artifacts/shoe-store/src/components/chat/AiChat.tsx` — floating AI assistant
- `artifacts/shoe-store/src/components/product/ProductCard.tsx` — product card component
- `artifacts/shoe-store/src/pages/` — all page components
- `artifacts/api-server/src/routes/` — all API route handlers
- `lib/db/src/schema.ts` — Drizzle schema
- `lib/api-spec/openapi.yaml` — OpenAPI contract
- `scripts/src/seed.ts` — database seeder (24 products, 8 categories)
