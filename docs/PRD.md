# HunarHub — Product Requirements Document (PRD)

## 1. Executive Summary & Problem Statement
Millions of skilled micro-entrepreneurs across India—including cobblers (mochis), potters (kumhars), local tailors (darzis), traditional artisans, and neighborhood small vendors—deliver high-quality craftsmanship and essential services every day, yet remain invisible in digital commerce. Customers struggle to discover trustworthy nearby craftspeople, verify fair pricing, or buy authentic handmade products without expensive middlemen commissions.

**HunarHub – Digital Marketplace for Local Micro-Entrepreneurs** bridges this gap with a mobile-first, warm, inclusive web platform built for both local service bookings (Pay on Service) and direct handmade product shopping (Cash on Delivery).

---

## 2. Objectives
- Connect Indian micro-entrepreneurs directly with customers in their city and beyond.
- Support both **doorstep/workshop service bookings** and **handmade product sales** inside one unified platform.
- Preserve and promote traditional crafts across five flagship categories (`Cobbler`, `Potter (Kumhar)`, `Tailor`, `Artisan`, `Small Vendor`).
- Eliminate platform/middlemen commissions and build trust via Admin entrepreneur verification and verified post-completion customer reviews.
- Empower low-digital-literacy users with large touch controls, clear visual cards, INR pricing, and an optional English/Hindi (`EN / हिं`) UI toggle.

---

## 3. Scope
### In Scope
- JWT + bcrypt authentication with three distinct RBAC roles: `customer`, `entrepreneur`, `admin`.
- Public marketplace with search, category filter, city filter, price filter, rating sort, and pagination.
- Binary image uploads (`<= 500 KB`) compressed client-side and stored inside MongoDB (`Image` collection) served via `/api/images/:id`.
- Atomic service slot booking preventing concurrent double bookings (`pending`/`accepted`/`in_progress` uniqueness on entrepreneur + date + time slot).
- Atomic product inventory checkout (`$gte` stock reservation + rollback compensation) with Cash on Delivery (COD).
- Entrepreneur dashboard for workshop profile, service CRUD, product CRUD, booking/order status transitions, working days/slots availability, and Recharts monthly earnings visualization.
- Admin control panel for entrepreneur approvals, category management, order/request monitoring, dispute resolution, user block/unblock, and platform KPI analytics.
- In-app notifications for bookings, orders, approvals, reviews, and disputes.

### Out of Scope
- Native Android/iOS mobile applications
- International shipping & logistics carrier APIs
- AI-powered personalization/recommendations
- Online payment gateway integration (COD & Pay on Service only)

---

## 4. Functional Requirements by Role
| Module | Key Capabilities |
| :--- | :--- |
| **Public / Discovery** | Landing page, category browsing, multi-filter search (skill, city, max price, rating sort), entrepreneur detail showcase, product catalog & detail view. |
| **Customer** | Registration, cart & COD checkout, order history & cancellation (`placed`), service booking modal with booked-slot blocking, booking cancellation, verified reviews, dispute/complaint creation. |
| **Micro-Entrepreneur** | Workshop registration (`pending` verification), profile photo & bio editor, service CRUD, product CRUD with stock tracking, booking lifecycle (`accept`, `reject`, `in_progress`, `completed`), order fulfillment (`confirmed`, `shipped`, `delivered`), availability toggle, monthly revenue Recharts analytics. |
| **Admin** | Approve/reject entrepreneurs, manage craft categories & suggested skills, monitor all orders & service requests, investigate & resolve disputes (`open`, `in_review`, `resolved`), block/unblock accounts, inspect 6 platform KPIs & charts. |

---

## 5. Platform KPIs (Admin Analytics)
1. **Registered & Approved Entrepreneurs** (and pending verification backlog)
2. **Active Users** (customers, artisans, admins not blocked)
3. **Service Request Conversion Rate** (`completed / total requests × 100%`)
4. **Product Sales Volume** (total non-cancelled COD order GMV in INR)
5. **Average Entrepreneur Earnings** (mean revenue across approved entrepreneurs)
6. **Customer Satisfaction Rating** (mean 1–5★ review score across verified bookings and orders)

---

## 6. Non-Functional Requirements
- **Performance:** Indexed text/filter queries, pagination, lazy-loaded images, sub-3-second interactive loads.
- **Concurrency Safety:** Zero stock overselling via conditional `$inc` queries; zero double-booked artisan slots via partial unique MongoDB index.
- **Security:** Helmet (`cross-origin` CORP for image serving), strict CORS allowlist, Express rate limiting, custom NoSQL `$`-operator and `<script>` sanitization, Zod schema validation, 12-round bcrypt hashing, and stateless JWT verification.
- **Accessibility & UX:** Mobile-first 375px-ready responsive grid, loading skeletons, empty states, error banners, and English/Hindi interface toggle.
