```markdown
# DormDrop — Campus-Exclusive Student Marketplace

DormDrop is a full-stack, hyper-local peer-to-peer marketplace built exclusively for verified college students to buy, sell, swap, and donate pre-owned textbooks, electronics, furniture, lab gear, and hostel essentials within their own campus community.

- **Live Web App (Vercel):** [https://dorm-drop-six.vercel.app](https://dorm-drop-six.vercel.app)
- **Backend Health Check (Render):** [https://dormdrop-jnb4.onrender.com/api/health](https://dormdrop-jnb4.onrender.com/api/health)

---

## Key Features

- **Curated Campus Access & OTP Email Verification:**
  - Students register under supported colleges and verify their official academic email domain (e.g., `@mlrit.ac.in`) via a SHA-256 hashed 6-digit OTP delivered over SMTP (Nodemailer) to earn a **Verified Student** badge.
- **Marketplace Listings & Availability Management:**
  - Create, edit, search, and filter listings by campus and category (`Books`, `Electronics`, `Furniture`, `Fashion`, `Gaming`, `Phones`, `Hostel`).
  - Sellers can toggle item availability between **Available** and **Sold**, automatically reflecting status badges across the feed, favorites, and item details.
- **Cloud Image Uploads (Cloudinary):**
  - Listing photos and user profile avatars upload via `Multer` + `Cloudinary` (`res.cloudinary.com` CDN URLs) with 5 MB file size validation.
- **Real-Time Peer-to-Peer Messaging:**
  - Direct buyer-seller chats with unread message badges, live polling, Web Audio notification chimes, pop-up toasts, conversation clearing, and a privacy-aware **Contact Info** modal.
- **Persistent Favorites:**
  - Save and manage favorite items in MongoDB with automatic cleanup when listings are deleted.
- **Product Reviews & Seller Replies:**
  - Item-level reviews and star ratings (starting from a `4.0` baseline) with support for multiple reviews, review editing, inline seller replies, and dynamic seller average rating rollups.
- **Profile & Privacy Controls:**
  - Manage campus details, residence hall, avatar, password updates, notification preferences (pop-ups and sound), privacy toggles (email visibility, residence hall visibility, direct message permissions), and UPI/payment preferences.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, React Router, Tailwind CSS, Axios, Lucide Icons, React Hot Toast |
| **Backend** | Node.js, Express.js, Mongoose, JSON Web Tokens (JWT), bcryptjs |
| **Database** | MongoDB Atlas |
| **Media & Email** | Cloudinary (`multer` memory storage), Nodemailer (Gmail SMTP) |
| **Deployment** | Vercel (Frontend), Render (Backend Web Service) |

---

## Project Structure

```text
DormDrop/
├── backend/
│   ├── config/          # Curated campus domains & Cloudinary configuration
│   ├── controllers/     # Auth, campus OTP, listings, messages, favorites, reviews
│   ├── middleware/      # JWT authentication & global error handling
│   ├── models/          # Mongoose schemas (User, Listing, Conversation, Message, Review)
│   ├── routes/          # Express REST API routes
│   ├── package.json
│   └── server.js        # Express entry point, CORS allowlist & health check
└── frontend/
    ├── src/
    │   ├── components/  # Navbar, Footer, Layout, ListingCard, Modals
    │   ├── config/      # Frontend campus configuration
    │   ├── pages/       # Landing, About, Login, Register, Explore/Home, ItemDetails, Create/Edit Listing, Favorites, Messages, Profile, Privacy, Terms, Contact, NotFound
    │   ├── services/    # Axios API client & auth interceptors
    │   └── App.jsx
    ├── package.json
    └── vite.config.js

```

---

## Local Development Setup

### 1. Clone the Repository

```bash
git clone [https://github.com/nellimanaswini-max/DormDrop.git](https://github.com/nellimanaswini-max/DormDrop.git)
cd DormDrop

```

### 2. Configure & Run the Backend

```bash
cd backend
npm install

```

Create a `backend/.env` file with the following variables:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173

# SMTP Configuration (for Campus OTP Verification)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_sender_email@gmail.com
SMTP_PASS=your_16_char_app_password
SMTP_FROM="DormDrop Verification <your_sender_email@gmail.com>"

# Cloudinary Configuration (for Image Uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

```

Start the backend server:

```bash
npm start

```

### 3. Configure & Run the Frontend

Open a second terminal:

```bash
cd frontend
npm install

```

Create a `frontend/.env` file:

```env
VITE_API_URL=http://localhost:5000/api

```

Start the Vite dev server:

```bash
npm run dev

```

---

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/auth/register` | Register a new student account |
| `POST` | `/api/auth/login` | Authenticate user and return JWT |
| `GET` / `PUT` | `/api/auth/profile` | Fetch or update profile details & avatar |
| `POST` | `/api/auth/verify-campus/send-otp` | Send 6-digit OTP to official campus email |
| `POST` | `/api/auth/verify-campus/confirm-otp` | Verify OTP and activate Verified Student badge |
| `GET` / `POST` | `/api/listings` | Fetch campus listings or create a new listing |
| `GET` / `PUT` / `DELETE` | `/api/listings/:id` | View, update, toggle status, or delete a listing |
| `POST` | `/api/upload` | Upload image to Cloudinary |
| `GET` / `POST` | `/api/favorites` | Fetch or toggle saved listings |
| `GET` / `POST` / `DELETE` | `/api/messages` | Manage conversations, send messages, or clear chats |
| `GET` / `POST` / `PUT` | `/api/reviews` | Fetch, post, edit product reviews, and add seller replies |

---

## Deployment Notes

* **Backend (Render):** Deployed from `backend/` using `npm install` and `npm start`, with `CLIENT_URL` restricted to the production Vercel domain (`https://dorm-drop-six.vercel.app`) and `/api/health` configured as the health check path. *(Note: On Render's free tier, the initial request after inactivity typically takes ~30–50 seconds while the instance wakes up.)*
* **Frontend (Vercel):** Deployed from `frontend/` using `npm run build` (`dist/`), connected to the Render backend via `VITE_API_URL`.

```

```