# Gharelu Sewa (घरेलु सेवा)

**A role-based service coordination platform connecting household service seekers with verified local professionals, filtered by municipal ward boundaries in Kathmandu, Nepal.**

---

## 🌟 Features

- **Multi-role Authentication** — Customer, Professional, Admin with JWT access + refresh tokens
- **Ward-based Filtering** — Service professionals matched by Kathmandu Metropolitan City wards (1–15)
- **Professional Onboarding** — Document upload (Multer), admin KYC verification, status tracking
- **Booking State Machine** — 10-status lifecycle (REQUESTED → ASSIGNED → ACCEPTED → IN_PROGRESS → COMPLETED → PAID → CLOSED) with role-guarded transitions
- **Real-time Notifications** — Socket.IO push for booking updates, assignments, and system alerts
- **Search & Discovery** — Filter professionals by ward, category, rating, hourly rate, and text search
- **Reviews & Ratings** — Post-service star ratings with auto-recalculated professional avgRating
- **Payment Integration** — Mock CASH/ONLINE + eSewa sandbox redirect flow
- **Admin Control Center** — Metrics dashboard, professional verification, booking assignment, user suspension

---

## 🛠️ Tech Stack

| Layer              | Technology                                      |
|--------------------|-------------------------------------------------|
| **Frontend**       | React 19 + Vite 8 + Tailwind CSS v4           |
| **UI Icons**       | lucide-react                                    |
| **Routing**        | react-router-dom v7                             |
| **HTTP Client**    | Axios (with JWT interceptors + 401 refresh)    |
| **WebSocket**      | Socket.IO 4 (client + server)                  |
| **Backend**        | Node.js + Express 4                             |
| **ORM**            | Prisma 5 (SQLite for local dev)               |
| **Auth**           | JWT (access + refresh) + bcryptjs              |
| **Validation**     | Zod                                             |
| **File Uploads**   | Multer (local storage in `server/uploads/`)    |
| **Testing**        | Jest + Supertest                                |

---

## 📋 Prerequisites

- **Node.js** 18+ and **npm** 8+
- Git (for cloning)

---

## 🚀 Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd "Gharelu sewa"
```

### 2. Server Setup

```bash
cd server
npm install
```

Create a `.env` file in `server/`:

```env
PORT=5000
DATABASE_URL="file:./prisma/dev.db"
JWT_ACCESS_SECRET=your-access-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
FRONTEND_URL=http://localhost:5173
BOOKING_ACCEPT_TIMEOUT_MINUTES=30
```

Run migrations and seed:

```bash
npx prisma migrate dev
npx prisma db seed
```

### 3. Client Setup

```bash
cd ../client
npm install
```

Create a `.env` file in `client/`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_WS_URL=http://localhost:5000
```

### 4. Start Both Services

**Terminal 1 (Server):**
```bash
cd server
npm run dev
```

**Terminal 2 (Client):**
```bash
cd client
npm run dev
```

The client will be available at **http://localhost:5173**, and the server at **http://localhost:5000**.

---

## 🧪 Running Tests

```bash
cd server
npm test
```

All 81 integration tests cover:
- Authentication (register, login, token refresh)
- Professional onboarding + admin verification
- Booking state machine (30+ transition scenarios)
- Review creation + avgRating recalculation
- Payment flows (CASH, MOCK, eSewa callback)

---

## 🔑 Demo Credentials

After seeding, use these accounts (password: **password123**):

| Role            | Email                         |
|-----------------|-------------------------------|
| **Admin**       | admin@gharelu.com             |
| **Customer**    | sita@example.com              |
| **Professional**| bikash.plumber@example.com    |

---

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login and get JWT tokens
- `POST /api/auth/refresh` — Refresh access token
- `POST /api/auth/logout` — Clear refresh token

### Bookings
- `POST /api/bookings` — Create booking (CUSTOMER)
- `GET /api/bookings/mine` — List my bookings (authenticated)
- `GET /api/bookings/:id` — Get booking details
- `GET /api/bookings` — List all bookings (ADMIN, paginated)
- `PATCH /api/bookings/:id/status` — Transition booking status
- `PATCH /api/bookings/:id/assign` — Assign professional (ADMIN)

### Professionals
- `POST /api/professionals/onboard` — Submit onboarding (PROFESSIONAL)
- `GET /api/professionals` — Search/filter professionals (public)
- `GET /api/professionals/:id` — Get professional details

### Reviews
- `POST /api/reviews` — Submit review (CUSTOMER, for COMPLETED+ bookings)
- `GET /api/reviews/professional/:professionalId` — List reviews for a pro

### Payments
- `POST /api/payments` — Initiate payment (CUSTOMER, for COMPLETED bookings)
- `GET /api/payments/esewa/callback` — eSewa gateway callback (mock)
- `GET /api/payments/booking/:bookingId` — Get payment records

### Notifications
- `GET /api/notifications` — List user notifications (paginated)
- `GET /api/notifications/unread-count` — Get unread count
- `PATCH /api/notifications/:id/read` — Mark notification as read
- `PATCH /api/notifications/read-all` — Mark all as read

### Admin
- `GET /api/admin/metrics` — Platform-wide metrics
- `GET /api/admin/professionals/pending` — Pending verifications
- `PATCH /api/admin/professionals/:id/verify` — Approve/Reject professional
- `GET /api/admin/users` — List all users
- `PATCH /api/admin/users/:id/suspend` — Suspend/Reactivate user

### Categories & Wards
- `GET /api/categories` — List service categories
- `POST /api/categories` — Create category (ADMIN)
- `PATCH /api/categories/:id` — Update category (ADMIN)
- `GET /api/wards` — List wards
- `POST /api/wards` — Create ward (ADMIN)
- `PATCH /api/wards/:id` — Update ward (ADMIN)

---

## 🔄 Booking State Machine

```
REQUESTED
  ↓ [ADMIN/SYSTEM assigns]
PROFESSIONAL_ASSIGNED
  ↓ [PROFESSIONAL accepts]        ↓ [PROFESSIONAL declines]
ACCEPTED                           DECLINED
  ↓ [PROFESSIONAL starts]            ↓ [ADMIN/SYSTEM re-matches]
IN_PROGRESS                        RE_MATCHING
  ↓ [PROFESSIONAL completes]         ↓
COMPLETED                          (loops back to PROFESSIONAL_ASSIGNED)
  ↓ [SYSTEM confirms payment]
PAID
  ↓ [SYSTEM closes after review period]
CLOSED

(CANCELLED can be reached from REQUESTED, PROFESSIONAL_ASSIGNED, or ACCEPTED by CUSTOMER/ADMIN)
```

**Role-based transitions** are enforced server-side by `server/src/logic/bookingStateMachine.js`.

---

## 🎨 Design System

- **Dark theme**: `bg-[#0b0f19]` navy base
- **Glassmorphism**: `.glass-card`, `.glass-panel`, `.glass-input` (defined in `index.css`)
- **Accent colors**: Indigo (primary), Emerald (success), Amber (warning), Cyan (info)
- **Typography**: Outfit (display/headings), Inter (body)
- **Icons**: lucide-react

---

## 📂 Project Structure

```
project-root/
├── client/               # React frontend (Vite + Tailwind v4)
│   ├── src/
│   │   ├── components/   # Reusable UI (Navbar, NotificationBell, StarRating, etc.)
│   │   ├── context/      # AuthContext, SocketContext, ToastContext
│   │   ├── pages/        # Landing, auth, customer, professional, admin
│   │   ├── services/     # api.js (Axios with interceptors)
│   │   └── utils/        # bookingStatus.js (status meta + formatters)
│   └── package.json
│
└── server/               # Express backend + Prisma ORM
    ├── prisma/
    │   ├── schema.prisma # 12 models (User, Professional, Booking, Review, Payment, etc.)
    │   └── seed.js       # Comprehensive demo data
    ├── src/
    │   ├── config/       # db, env, multer
    │   ├── controllers/  # auth, booking, professional, review, payment, notification, admin
    │   ├── logic/        # bookingStateMachine, matchingService
    │   ├── middlewares/  # auth, roleGuard, errorHandler, rateLimiter
    │   ├── routes/       # Express route modules
    │   ├── sockets/      # socket.js (Socket.IO init + emitToUser/emitToRole)
    │   ├── validators/   # Zod schemas
    │   └── jobs/         # bookingTimeoutWorker (auto-decline stale assignments)
    ├── tests/            # Jest integration tests (81 passing)
    └── package.json
```

---

## 🐛 Known Limitations

- **SQLite** is used for local development; production should use PostgreSQL (schema is fully compatible)
- **eSewa integration** is a mock/sandbox redirect flow, not connected to real gateway
- **Email notifications** are not implemented (notifications are in-app only via Socket.IO + database)
- **File upload cleanup** is manual (uploaded documents are not auto-deleted)

---

## 📜 License

This project is a capstone/demo application. All rights reserved.

---

**Built with ❤️ for Gharelu Sewa — connecting homes with trusted service professionals in Kathmandu.**
