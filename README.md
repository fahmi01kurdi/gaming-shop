# Nexa Gaming — Complete Full-Stack Gaming E-Commerce Package

A turnkey, agency-ready **Frontend + Backend + Admin Dashboard** gaming e-commerce platform inspired by modern Kurdish/Iraqi gaming storefronts. Designed for **one-click client handoff** and instant white-labeling.

## ✨ What's Included
- **Modern Responsive Storefront (`/frontend`)**:
  - Signature royal-purple & lavender deals showcase ("Black Friday" promo banner + discount cards)
  - Live instant search with dropdown suggestions
  - Category, Brand, Discount, and Price sorting filters
  - **IQD (د.ع) / USD ($) Currency Switcher**
  - Slide-out Shopping Cart with live subtotal
  - Side-by-side **Product Comparison** (up to 3 items)
  - Product Quick-View Modal with full technical specs & **WhatsApp Direct Order** button
  - Checkout with **Kurdistan Region & Iraq city shipping rates**, Cash on Delivery, FIB, FastPay, ZainCash, and Promo Codes (`BLACKFRIDAY`, `KURDISTAN10`, `WELCOME5`)
  - Live **Order Tracking** by Order ID (demo: `ORD-2026-1001`)
- **RESTful Node.js / Express Backend (`/backend`)**:
  - Secure authentication (`crypto.scrypt` password hashing + HMAC-SHA256 signed JWT tokens)
  - Full Product CRUD API (`/api/products`)
  - Order creation, stock deduction, coupon validation, and tracking API (`/api/orders`)
  - Zero-config persistent JSON database (`backend/db/data.json`, auto-seeded on first run)
- **Store Admin Dashboard (`/admin`)**:
  - Live KPI cards (Total Revenue, Total Orders, Pending Orders, Active Products)
  - Add & Delete products directly from the browser
  - Update customer order statuses (`Pending` → `Confirmed` → `Shipped` → `Delivered`)

---

## 🚀 Quick Start (1-Click Launch)

### Prerequisites
- Install [Node.js](https://nodejs.org/) (v18 or newer).

### Windows (One-Click)
Double-click **`start.bat`** — it automatically installs dependencies, starts the server, and opens `http://localhost:3000`.

### macOS / Linux / Terminal
```bash
npm install
npm start
```
Then open:
- **Storefront:** `http://localhost:3000`
- **Admin Panel:** `http://localhost:3000/admin`

---

## 🔐 Demo Credentials
- **Admin:** `admin@nexagaming.iq` / `admin123`
- **Customer:** `customer@nexagaming.iq` / `user123`
- **Promo Codes:** `BLACKFRIDAY` (15% off), `KURDISTAN10` (10% off), `WELCOME5` (5% off)

---

## 🎨 Rebranding for Any Client (30 Seconds)
Open **`frontend/js/config.js`** and edit `brandName`, `brandShort`, `phone`, `whatsapp`, `email`, `location`, and `usdExchangeRate`. Everything across the header, promo banner, WhatsApp checkout button, and footer updates automatically.
