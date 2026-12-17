# HunarHub — Digital Marketplace for Local Micro-Entrepreneurs

A production-ready full-stack MERN marketplace connecting India's skilled micro-entrepreneurs (**Cobblers, Potters/Kumhars, Tailors, Artisans, and Small Vendors**) directly with customers for **handmade product orders (Cash on Delivery)** and **doorstep/workshop service bookings (Pay on Service)** with zero middlemen commissions.

---

## Live Deployment

- **Live Web App (Vercel):** https://hunarhub-chi.vercel.app
- **Live REST API (Render):** https://hunarhub-api-nlm5.onrender.com (Health check: `https://hunarhub-api-nlm5.onrender.com/api/health`)
- **Project Explanation Video (5–7 min Walkthrough):** [Watch Narrated Walkthrough (MP4)](https://github.com/thakurji12034-pixel/HunarHub-Digital-Marketplace-for-Local-Micro-Entrepreneurs/raw/main/docs/demo/HunarHub_Project_Explanation.mp4)
- **Database:** MongoDB Atlas (`hunarhub` database on cluster `TANWAR`)

### Demo Login Credentials
| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@hunarhub.in` | `Admin@HunarHub2026` |
| **Customer** | `ananya@hunarhub.in` | `Hunar@123` |
| **Micro-Entrepreneur (Potter/Kumhar)** | `ramesh.kumhar@hunarhub.in` | `Hunar@123` |

---

## Key Features

1. **Customer Experience (Mobile-First + EN / हिं Bilingual UI Toggle)**
   - Browse local artisans across 5 traditional craft categories (`Cobbler`, `Potter (Kumhar)`, `Tailor`, `Artisan`, `Small Vendor`).
   - Search and filter by skill, Indian city, maximum price, and rating sort with pagination.
   - View detailed entrepreneur profiles (skills, years of experience, availability schedule, services, products, verified customer reviews).
   - Book doorstep or workshop services with real-time slot locking (**zero concurrent double bookings**).
   - Shop handmade products via persistent cart and Cash on Delivery (COD) checkout with **atomic inventory decrement** (zero overselling).
   - Track orders & bookings, submit verified ratings/reviews after completion, raise disputes/complaints, and receive in-app status notifications.

2. **Micro-Entrepreneur Dashboard**
   - Workshop onboarding & profile editor with compressed image uploads (`<= 500 KB`) stored safely in MongoDB (`/api/images/:id`).
   - Full CRUD for **Services** and **Handmade Products** with stock management.
   - Accept, reject, start, or complete incoming service requests; confirm, ship, or mark COD orders delivered.
   - Configure working days, time slots, and active availability status.
   - Interactive Recharts monthly revenue analytics comparing service earnings vs product sales.
   - Admin verification gate (`pending` → `approved`) before profiles appear publicly.

3. **Admin Control Panel & Analytics**
   - **6 Platform KPIs:** Registered/Approved Entrepreneurs, Active Users, Service Request Conversion Rate, Product Sales Volume, Average Entrepreneur Earnings, Customer Satisfaction Rating.
   - Interactive Recharts charts for category earnings breakdown and monthly order/booking trends.
   - Entrepreneur approval/rejection workflow, Category & Skill management, live Orders & Requests monitor, Dispute resolution (`open` → `in_review` → `resolved`), and user block/unblock controls.

---

## Tech Stack

- **Frontend:** React 18 (Vite), Tailwind CSS v4, React Router v6, Axios, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js (MVC), Mongoose ODM, Zod validation, Multer (`<= 500 KB` MongoDB binary image storage)
- **Security:** JWT + bcrypt (12 rounds), Role-Based Access Control (`customer`, `entrepreneur`, `admin`), Helmet, strict CORS, Express Rate Limit, custom NoSQL/XSS sanitization
- **Testing:** `node:test`, Supertest, `mongodb-memory-server`, Playwright headless Chromium E2E
- **Hosting:** Vercel (Frontend), Render (Backend), MongoDB Atlas (Database)

---

## Folder Structure

```text
HunarHub – Digital Marketplace for Local Micro-Entrepreneurs/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seed/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── report/
│   └── demo/
├── render.yaml
└── README.md
```

---

## Environment Variables

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/hunarhub?retryWrites=true&w=majority
JWT_SECRET=<64-char-random-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=https://your-vercel-app.vercel.app
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=https://your-render-api.onrender.com/api
```

---

## Local Setup, Seeding & Testing

1. **Backend:**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Add MONGODB_URI and JWT_SECRET in .env
   npm run seed
   npm run dev
   ```
2. **Frontend:**
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
3. **Run Backend API Integration Suite:**
   ```bash
   cd backend
   npm test
   ```

---

## Screenshots Overview

Live production screenshots are archived in `./docs/report/images/`:
- `fig_home.png` — Landing page, craft categories & featured artisans
- `fig_browse.png` — Category, city, price & rating filters
- `fig_profile.png` — Entrepreneur workshop showcase, services, products & slot booking
- `fig_products.png` & `fig_cart.png` — Handmade marketplace & COD checkout
- `fig_login.png` — Role login & demo shortcuts
- `fig_entrepreneur.png` — Artisan dashboard & Recharts monthly revenue
- `fig_admin.png` — Admin KPIs, charts, approvals & dispute workflows
- `fig_mobile.png` — 375px mobile-first responsive layout

---

## Documentation & Deliverables
- [Product Requirements Document (PRD)](./docs/PRD.md)
- [System Architecture & API Spec](./docs/ARCHITECTURE.md)
- [Detailed Project Report (PDF)](./docs/report/HunarHub_Project_Report.pdf)
- [Detailed Project Report (Word DOCX)](./docs/report/HunarHub_Project_Report.docx)
- [Project Explanation Walkthrough Video (MP4)](./docs/demo/HunarHub_Project_Explanation.mp4)
