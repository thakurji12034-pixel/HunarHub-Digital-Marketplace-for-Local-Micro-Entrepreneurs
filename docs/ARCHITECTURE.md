# HunarHub — System Architecture & API Specification

## 1. High-Level 3-Tier Architecture
1. **Presentation Tier (Vercel):** React 18 SPA bundled with Vite, styled using Tailwind CSS (`#C2410C` terracotta, `#D97706` mustard, `#14532D` deep green, `#FAF7F2` cream), using React Router v6, Axios interceptors, and Recharts. SPA routing uses `frontend/vercel.json` rewrites.
2. **Application Tier (Render Web Service):** Node.js + Express.js REST API structured cleanly in MVC layers (`models/`, `controllers/`, `routes/`, `middleware/`, `utils/`). Protected by Helmet, CORS, rate limiting, Zod validation, Multer memory uploads (`<= 500 KB`), and JWT RBAC middleware.
3. **Database Tier (MongoDB Atlas — `hunarhub` database):** 11 Mongoose collections (`users`, `images`, `categories`, `entrepreneurs`, `services`, `products`, `servicerequests`, `orders`, `reviews`, `complaints`, `notifications`).

---

## 2. Entity-Relationship (ER) Summary
- **User (1) ↔ (0..1) Entrepreneur:** Linked via `Entrepreneur.user`.
- **Category (1) ↔ (N) Entrepreneur:** Each artisan belongs to one craft category (`Cobbler`, `Potter (Kumhar)`, `Tailor`, `Artisan`, `Small Vendor`).
- **Entrepreneur (1) ↔ (N) Service / Product:** Services define booked offerings; Products track inventory `stock` and `/api/images/:id` URLs stored in `Image`.
- **Customer `User` (1) ↔ (N) ServiceRequest / Order:**
  - `ServiceRequest` links `customer`, `entrepreneur`, `service`, `scheduledDate`, `timeSlot`, `status` with a unique partial index on `{ entrepreneur, scheduledDate, timeSlot }` for active statuses (`pending`, `accepted`, `in_progress`).
  - `Order` embeds line items referencing `product` and `entrepreneur` with COD total and lifecycle status.
- **Review & Complaint:** Reference `customer`/`raisedBy`, `entrepreneur`, and optional `serviceRequest`/`order`.
- **Notification:** Targets `user` on booking, order, verification, review, or dispute events.

---

## 3. REST API Endpoint Reference
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API and MongoDB connection health status |
| `POST` | `/api/auth/register` | Public | Register Customer or Micro-Entrepreneur |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT + profile |
| `GET` | `/api/auth/me` | Protected | Current user + entrepreneur profile |
| `GET` | `/api/auth/notifications` | Protected | Fetch latest 25 in-app notifications |
| `PATCH` | `/api/auth/notifications/read` | Protected | Mark user notifications as read |
| `POST` | `/api/images/upload` | Protected | Upload compressed image (`<= 500 KB`) to MongoDB |
| `GET` | `/api/images/:id` | Public | Stream binary image from MongoDB |
| `GET` | `/api/marketplace/categories` | Public | List active craft categories |
| `GET` | `/api/marketplace/entrepreneurs` | Public | Search, filter, sort & paginate approved artisans |
| `GET` | `/api/marketplace/entrepreneurs/:id` | Public | Artisan detail, services, products, reviews, booked slots |
| `GET` | `/api/marketplace/products` | Public | Filter, sort & paginate approved products |
| `GET` | `/api/marketplace/products/:id` | Public | Product details & related items |
| `GET` | `/api/entrepreneur/dashboard` | Entrepreneur | KPIs + monthly revenue chart data |
| `PUT` | `/api/entrepreneur/profile` | Entrepreneur | Update workshop profile & photo |
| `PUT` | `/api/entrepreneur/availability` | Entrepreneur | Update working days, slots & availability flag |
| `GET/POST/PUT/DELETE` | `/api/entrepreneur/services(/:id)` | Entrepreneur | Full CRUD for offered services |
| `GET/POST/PUT/DELETE` | `/api/entrepreneur/products(/:id)` | Entrepreneur | Full CRUD for handmade products |
| `GET` | `/api/entrepreneur/requests` | Entrepreneur | View incoming service requests |
| `GET` | `/api/entrepreneur/orders` | Entrepreneur | View incoming COD product orders |
| `POST` | `/api/requests` | Customer | Place service request (concurrency guarded) |
| `GET` | `/api/requests/mine` | Customer | Customer booking history |
| `PATCH` | `/api/requests/:id/status` | Protected | Transition service booking status |
| `POST` | `/api/orders` | Customer | Place COD order (atomic stock decrement) |
| `GET` | `/api/orders/mine` | Customer | Customer order history |
| `PATCH` | `/api/orders/:id/status` | Protected | Update order status or cancel & restore stock |
| `POST` | `/api/reviews` | Customer | Rate completed service or delivered order |
| `POST` | `/api/complaints` | Protected | Raise customer/artisan dispute |
| `GET` | `/api/complaints/mine` | Protected | View own complaints & admin notes |
| `GET` | `/api/admin/analytics` | Admin | 6 platform KPIs + category & monthly charts |
| `GET` | `/api/admin/entrepreneurs` | Admin | List all entrepreneurs (filter by verification) |
| `PATCH` | `/api/admin/entrepreneurs/:id/verify` | Admin | Approve or reject entrepreneur profile |
| `GET` | `/api/admin/categories` | Admin | Manage marketplace categories |
| `POST/PUT` | `/api/admin/categories(/:id)` | Admin | Create or edit categories & skills |
| `GET` | `/api/admin/activity` | Admin | Monitor recent platform orders & service requests |
| `GET` | `/api/admin/complaints` | Admin | List all platform disputes |
| `PATCH` | `/api/admin/complaints/:id` | Admin | Update dispute status & response notes |
| `GET` | `/api/admin/users` | Admin | List platform users |
| `PATCH` | `/api/admin/users/:id/status` | Admin | Block or unblock user account |
