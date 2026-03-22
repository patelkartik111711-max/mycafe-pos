# ☕ MyCafe POS — Full Stack

A production-ready Point of Sale system for café businesses.
**Stack:** React + Vite · Node.js + Express · MongoDB Atlas · Socket.IO

---

## 📁 Project Structure

```
mycafe-pos/
├── api/                    # Node.js backend
│   ├── models/             # Mongoose schemas
│   ├── routes/             # Express route handlers
│   ├── middleware/         # Auth middleware
│   ├── lib/                # DB connection
│   ├── index.js            # Main server + Socket.IO
│   ├── seed.js             # Database seeder
│   └── railway.json        # Railway deploy config
│
└── frontend/               # React + Vite app
    ├── src/
    │   ├── components/
    │   │   ├── auth/       # LoginScreen
    │   │   ├── pos/        # OrderTab, KitchenTab, HistoryTab, MenuTab, DeliveryTab
    │   │   └── owner/      # OwnerDashboard
    │   ├── store/          # Zustand (auth, cart)
    │   ├── hooks/          # useOrders, useMenu, useWindowSize
    │   ├── lib/            # api.js, socket.js, print.js
    │   └── App.jsx
    └── vercel.json         # Vercel deploy config
```

---

## 🔑 Default Login Credentials

| Account          | PIN  |
|------------------|------|
| Owner            | 1234 |
| My Cafe MG Road  | 1111 |
| My Cafe Koramangala | 2222 |

---

## 🚀 Local Development

### 1. Clone & install

```bash
git clone https://github.com/yourusername/mycafe-pos.git
cd mycafe-pos
npm run install:all
```

### 2. Configure backend

```bash
cd api
cp .env.example .env
```

Edit `api/.env`:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/mycafepos
JWT_SECRET=any_long_random_string_here
FRONTEND_URL=http://localhost:5173
PORT=5000
NODE_ENV=development
```

### 3. Seed the database

```bash
cd api
node seed.js
```

### 4. Configure frontend

```bash
cd frontend
cp .env.example .env
```

Leave `VITE_API_URL` blank for local dev (Vite proxy handles it automatically).

### 5. Start both servers

```bash
# From project root
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

---

## ☁️ Production Deployment

### Step 1 — Deploy Backend to Railway

Railway supports WebSockets and persistent Node.js processes (Vercel does not).

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**
2. Select the repo, set **Root Directory** to `api`
3. Add environment variables in Railway dashboard:

```
MONGODB_URI      = mongodb+srv://...
JWT_SECRET       = your_secret_here
FRONTEND_URL     = https://your-app.vercel.app
NODE_ENV         = production
PORT             = 5000
```

4. Railway will auto-detect Node.js and run `node index.js`
5. Copy your Railway domain, e.g. `https://mycafe-api.up.railway.app`

### Step 2 — Run the seeder (once)

In Railway dashboard → your service → **Shell**:
```bash
node seed.js
```

### Step 3 — Deploy Frontend to Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project** → import repo
2. Set **Root Directory** to `frontend`
3. Add environment variable:

```
VITE_API_URL    = https://mycafe-api.up.railway.app/api
VITE_SOCKET_URL = https://mycafe-api.up.railway.app
```

4. Deploy — Vercel auto-detects Vite

---

## 🍕 Zomato / Swiggy Integration

### Connecting your account

1. Log in as a staff or owner
2. Go to **Delivery** tab
3. Click **Connect** next to Zomato or Swiggy
4. Enter your **Restaurant ID** and **API Key** from the partner dashboard
5. Copy the **Webhook URL** shown after connecting
6. Paste the webhook URL in your Zomato/Swiggy partner dashboard settings

### How it works

- Zomato/Swiggy send a POST to your webhook URL when a new order arrives
- The backend parses and normalizes the order
- It appears instantly in the Delivery tab via Socket.IO
- Staff marks order **Ready** → platform notifies the rider

---

## 🔄 Real-time Multi-User Sync

All connected devices in the same café receive live updates via **Socket.IO**:

- New order placed → all kitchen screens update instantly
- Status change (Preparing → Ready → Served) → synced across devices
- Menu changes → all order screens reflect immediately
- **Optimistic concurrency**: if two people try to update the same order simultaneously, the second update gets a conflict error and refreshes automatically

---

## 🔐 Role-Based Access

| Feature                    | Owner | Staff |
|----------------------------|-------|-------|
| View/Place Orders          | ✅    | ✅    |
| Kitchen & History          | ✅    | ✅    |
| Manage Menu                | ✅    | ✅    |
| See Revenue in History     | ✅    | ❌    |
| Download PDF Report        | ✅    | ❌    |
| Change ANY PIN             | ✅    | ❌    |
| Owner Dashboard            | ✅    | ❌    |
| Add/Remove Cafés           | ✅    | ❌    |
| Cross-café History         | ✅    | ❌    |
| Backup / Restore           | ✅    | ❌    |

---

## 📱 Responsive Breakpoints

| Screen     | Layout                                      |
|------------|---------------------------------------------|
| Mobile <640px | Single column, FAB cart button, icon-only nav |
| Tablet 640–1024px | 2-col grids, full nav labels         |
| Desktop >1024px | Side-by-side menu + cart, full layout  |

---

## 🧾 Receipt Printing

Click the 🖨️ button on any order card or history row.
On first print, a setup dialog appears — choose:
- Printer type: Default / Thermal / Laser
- Paper size: 80mm / 58mm / A4
- Copy mode: Both / Customer only / Owner only

---

## 📦 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/auth/accounts` | List login accounts |
| POST | `/api/auth/login` | Login with userId + PIN |
| PUT | `/api/auth/change-pin` | Owner changes any PIN |
| GET | `/api/cafes` | List all cafés (owner) |
| POST | `/api/cafes` | Create café |
| PUT | `/api/cafes/:id` | Rename café |
| DELETE | `/api/cafes/:id` | Remove café |
| GET | `/api/cafes/overview` | Owner stats |
| GET | `/api/cafes/:id/menu` | Menu items |
| POST | `/api/cafes/:id/menu` | Add item |
| PUT | `/api/cafes/:id/menu/:itemId` | Edit item |
| DELETE | `/api/cafes/:id/menu/:itemId` | Delete item |
| GET | `/api/cafes/:id/orders` | Order history |
| GET | `/api/cafes/:id/orders/active` | Active orders |
| POST | `/api/cafes/:id/orders` | Place order |
| PUT | `/api/cafes/:id/orders/:oid/status` | Update status |
| GET | `/api/cafes/:id/delivery/accounts` | Delivery connections |
| POST | `/api/cafes/:id/delivery/accounts` | Connect platform |
| POST | `/api/delivery/webhook/:platform/:cafeId` | Incoming webhook |
| GET | `/api/backup` | Export JSON |
| POST | `/api/backup/restore` | Import JSON |

---

## 🛠️ Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, TailwindCSS, Zustand |
| Backend | Node.js, Express, Socket.IO |
| Database | MongoDB Atlas (Mongoose) |
| Auth | JWT + bcrypt PIN hashing |
| Real-time | Socket.IO (WebSockets) |
| PDF | jsPDF + jspdf-autotable |
| Backend Deploy | Railway |
| Frontend Deploy | Vercel |

---

## 📝 License

MIT
