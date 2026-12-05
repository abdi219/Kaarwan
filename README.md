# Kaarwan — Travel & Tour Packages Booking Website

A lightweight, responsive travel and tour package booking website built with **HTML5, CSS3 (Flexbox & Grid), Vanilla JavaScript**, and a **zero-dependency Node.js + File-Based NoSQL JSON backend** for the **Web Development Technologies (CDE6501)** course.

---

## Key Features

- **Seamless Looping Video Hero** — Full-viewport dual-video crossfade hero with a featured departure postcard and live highlights.
- **Pinterest-Style Irregular City Gallery** — Sculpted organic photo frames with category filtering (*All Places*, *Mountains*, *Beach*, *Culture*), wishlist saving, and click-to-open day-by-day trip plans.
- **Interactive Destination Spotlight & Trip Cost Calculator** — Pick a destination, hotel tier (*Standard*, *Deluxe*, *Luxury*), traveler count, and optional add-ons for an instant live price estimate.
- **Tour Packages & Comparison Table** — Search, filter by region, sort by price/duration, and compare all 6 packages side-by-side in a responsive HTML table.
- **Per-Account Authentication & Profile Portal** — Sign Up (with live password strength meter), Sign In (with Show/Hide toggle), and a personal **My Account** workspace showing only that user's booked trips, saved places, and editable profile settings.
- **Account-Protected Trip Booking** — Browsing and price estimation are open to everyone; booking requires signing in and automatically returns you to your selected package.
- **Live Contact Reviews & Admin Panel** — Submitted contact messages and traveler reviews save to `db/messages.json`, appear live on the Contact page, and can be managed (along with bookings and registered users) inside `admin.html`.

---

## Project Structure

```text
├── index.html          # Landing page (Video Hero, Gallery, Spotlight, Calculator, Reviews)
├── packages.html       # All tour packages, filters, sorting, and comparison table
├── booking.html        # Account-protected booking form, live summary, and user's bookings
├── auth.html           # Sign In, Create Account, and Profile Dashboard
├── contact.html        # Contact / review form and live recent reviews
├── admin.html          # Admin Panel for managing bookings, messages, and users
├── server.js           # Zero-dependency Node.js server + REST API + /database viewer
├── css/
│   └── kaarwan.css     # Unified responsive stylesheet (Flexbox, CSS Grid, media queries)
├── js/
│   ├── data.js         # Tour packages array
│   ├── main.js         # Shared nav, seamless hero video, gallery, modal, estimator, wishlist
│   ├── packages.js     # Package filtering, search, sorting, and comparison table
│   ├── booking.js      # Booking validation, live pricing, and per-user bookings
│   ├── auth.js         # Login, registration, password strength, and profile workspace
│   ├── contact.js      # Contact form validation, ratings, and live review feed
│   └── admin.js        # Admin authentication and live NoSQL management actions
├── db/                 # File-based NoSQL JSON collections
│   ├── users.json
│   ├── bookings.json
│   └── messages.json
└── images/             # Custom travel photography, looping hero MP4, and SVG favicon
```

---

## Demo Accounts

- **Traveler Account:** `abdullah@kaarwan.pk` / `travel123` (1-click **Quick Login** on `auth.html`)
- **Admin Panel:** `admin@kaarwan.pk` / `admin123` (open `admin.html` or sign in directly from `auth.html`)

---

## How to Run Locally

### Option 1: Full Backend + NoSQL JSON Database (Recommended)
Requires [Node.js](https://nodejs.org/) (no `npm install` needed):

```bash
node server.js
```

- Website: `http://localhost:3000`
- Admin Panel: `http://localhost:3000/admin.html`
- Live NoSQL JSON Viewer: `http://localhost:3000/database`

### Option 2: Deploy on Vercel (Static Frontend)
1. Import the GitHub repository (`abdi219/Kaarwan`) in [Vercel](https://vercel.com/).
2. Keep the default static settings (no build command required, output directory `.`).
3. Click **Deploy** — the site automatically falls back to browser `localStorage` so accounts, bookings, wishlists, reviews, and the Admin Panel work seamlessly online.
