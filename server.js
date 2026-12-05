/* ==========================================================================
   Kaarwan Backend Server + File-Based NoSQL Document Store (Zero Dependencies)
   Run with: node server.js
   - Website:       http://localhost:3000
   - Admin Panel:   http://localhost:3000/admin.html
   - Raw JSON View: http://localhost:3000/database
   ========================================================================== */

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const ROOT = __dirname;
const DB_DIR = path.join(ROOT, "db");

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

/* ---------- Simple NoSQL JSON Collection Helpers ---------- */
function readCollection(name) {
  const filePath = path.join(DB_DIR, `${name}.json`);
  if (!fs.existsSync(filePath)) return [];
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return [];
  }
}

function writeCollection(name, documents) {
  const filePath = path.join(DB_DIR, `${name}.json`);
  fs.writeFileSync(filePath, JSON.stringify(documents, null, 2), "utf8");
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4"
};

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  const urlPath = parsedUrl.pathname;

  /* ---------- Auth API (NoSQL: db/users.json) ---------- */
  if (req.method === "POST" && urlPath === "/api/auth/register") {
    return readJsonBody(req, (body) => {
      const users = readCollection("users");
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "").trim();
      const password = String(body.password || "");

      if (name.length < 2 || !email.includes("@") || password.length < 6) {
        return sendJson(res, 400, { error: "Please provide a valid name, email, and password (6+ chars)." });
      }
      if (users.some((u) => u.email === email)) {
        return sendJson(res, 409, { error: "An account with this email already exists." });
      }

      const newUser = {
        id: "usr-" + Math.floor(1000 + Math.random() * 9000),
        name,
        email,
        phone: String(body.phone || "").trim(),
        password,
        wishlist: [],
        createdAt: new Date().toISOString().split("T")[0]
      };

      users.push(newUser);
      writeCollection("users", users);

      return sendJson(res, 201, {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          phone: newUser.phone,
          wishlist: [],
          createdAt: newUser.createdAt
        }
      });
    });
  }

  if (req.method === "POST" && urlPath === "/api/auth/login") {
    return readJsonBody(req, (body) => {
      const users = readCollection("users");
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const matched = users.find((u) => u.email === email && u.password === password);

      if (!matched) {
        return sendJson(res, 401, { error: "Wrong email or password." });
      }

      return sendJson(res, 200, {
        user: {
          id: matched.id,
          name: matched.name,
          email: matched.email,
          phone: matched.phone || "",
          wishlist: matched.wishlist || [],
          createdAt: matched.createdAt || "2026-09-01"
        }
      });
    });
  }

  if (req.method === "POST" && urlPath === "/api/auth/update-profile") {
    return readJsonBody(req, (body) => {
      const users = readCollection("users");
      const email = String(body.email || "").trim().toLowerCase();
      const user = users.find((u) => u.email === email);
      if (!user) return sendJson(res, 404, { error: "Account not found." });

      if (body.name && body.name.trim().length >= 2) user.name = body.name.trim();
      user.phone = String(body.phone || "").trim();
      writeCollection("users", users);

      return sendJson(res, 200, {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          wishlist: user.wishlist || [],
          createdAt: user.createdAt || "2026-09-01"
        }
      });
    });
  }

  /* ---------- Wishlist Sync API (NoSQL: db/users.json) ---------- */
  if (req.method === "POST" && urlPath === "/api/wishlist") {
    return readJsonBody(req, (body) => {
      const users = readCollection("users");
      const user = users.find((u) => u.email === String(body.email || "").toLowerCase());
      if (user) {
        user.wishlist = Array.isArray(body.wishlist) ? body.wishlist : [];
        writeCollection("users", users);
      }
      return sendJson(res, 200, { status: "updated" });
    });
  }

  /* ---------- Bookings API (Per-User & Admin in db/bookings.json) ---------- */
  if (req.method === "GET" && urlPath === "/api/bookings") {
    const emailFilter = (parsedUrl.searchParams.get("email") || "").trim().toLowerCase();
    const allBookings = readCollection("bookings");
    const result = emailFilter
      ? allBookings.filter(
          (b) => (b.userEmail || b.email || "").toLowerCase() === emailFilter
        )
      : allBookings;
    return sendJson(res, 200, result);
  }

  if (req.method === "POST" && urlPath === "/api/bookings") {
    return readJsonBody(req, (booking) => {
      const bookings = readCollection("bookings");
      const doc = {
        status: "Confirmed",
        ...booking
      };
      bookings.unshift(doc);
      writeCollection("bookings", bookings);
      return sendJson(res, 201, { status: "saved", booking: doc });
    });
  }

  if (req.method === "PATCH" && urlPath.startsWith("/api/bookings/")) {
    const ref = decodeURIComponent(urlPath.replace("/api/bookings/", ""));
    return readJsonBody(req, (body) => {
      const bookings = readCollection("bookings");
      const item = bookings.find((b) => b.ref === ref);
      if (!item) return sendJson(res, 404, { error: "Booking not found." });
      if (body.status) item.status = String(body.status);
      writeCollection("bookings", bookings);
      return sendJson(res, 200, { status: "updated", booking: item });
    });
  }

  if (req.method === "DELETE" && urlPath.startsWith("/api/bookings/")) {
    const ref = decodeURIComponent(urlPath.replace("/api/bookings/", ""));
    const bookings = readCollection("bookings").filter((b) => b.ref !== ref);
    writeCollection("bookings", bookings);
    return sendJson(res, 200, { status: "deleted", ref });
  }

  /* ---------- Contact & Reviews API (NoSQL: db/messages.json) ---------- */
  if (req.method === "GET" && urlPath === "/api/messages") {
    return sendJson(res, 200, readCollection("messages"));
  }

  if (req.method === "POST" && urlPath === "/api/messages") {
    return readJsonBody(req, (msg) => {
      const messages = readCollection("messages");
      const doc = {
        id: "msg-" + Math.floor(1000 + Math.random() * 9000),
        read: false,
        ...msg
      };
      messages.unshift(doc);
      writeCollection("messages", messages);
      return sendJson(res, 201, { status: "received", message: doc });
    });
  }

  if (req.method === "DELETE" && urlPath.startsWith("/api/messages/")) {
    const id = decodeURIComponent(urlPath.replace("/api/messages/", ""));
    const messages = readCollection("messages").filter((m) => m.id !== id);
    writeCollection("messages", messages);
    return sendJson(res, 200, { status: "deleted", id });
  }

  /* ---------- Admin Users List API (Safe: Passwords Removed) ---------- */
  if (req.method === "GET" && urlPath === "/api/admin/users") {
    const safeUsers = readCollection("users").map(({ password, ...safe }) => safe);
    return sendJson(res, 200, safeUsers);
  }

  /* ---------- Raw NoSQL JSON Viewer Page ---------- */
  if (req.method === "GET" && (urlPath === "/database" || urlPath === "/submissions")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(renderDatabasePage());
  }

  /* ---------- Static File Server (HTML, CSS, JS, Images, MP4 Video) ---------- */
  const safePath = urlPath === "/" ? "/index.html" : urlPath;
  const filePath = path.join(ROOT, safePath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    return res.end("404 Not Found");
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  if (ext === ".mp4") {
    const stat = fs.statSync(filePath);
    const range = req.headers.range;
    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": "video/mp4"
      });
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }
  }

  res.writeHead(200, { "Content-Type": contentType });
  fs.createReadStream(filePath).pipe(res);
});

function readJsonBody(req, callback) {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    try {
      callback(JSON.parse(body));
    } catch {
      callback({});
    }
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function renderDatabasePage() {
  const users = readCollection("users").map(({ password, ...safe }) => safe);
  const bookings = readCollection("bookings");
  const messages = readCollection("messages");

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <title>NoSQL Database | Kaarwan</title>
        <link rel="icon" type="image/svg+xml" href="/images/favicon.svg" />
        <link rel="stylesheet" href="/css/kaarwan.css" />
      </head>
      <body style="padding: 3rem 0">
        <div class="container">
          <span class="eyebrow">File-Based NoSQL Store (/db)</span>
          <h1>Live JSON Collections</h1>
          <p style="margin: 0.75rem 0 2rem; display: flex; gap: 1.5rem">
            <a href="/" class="text-link">&larr; Back to Website</a>
            <a href="/admin.html" class="text-link">Open Admin Panel &rarr;</a>
          </p>

          <div class="form-card" style="margin-bottom: 1.5rem">
            <h3>users.json (${users.length})</h3>
            <pre style="margin-top: 1rem; overflow-x: auto; font-size: 0.84rem">${JSON.stringify(users, null, 2)}</pre>
          </div>

          <div class="form-card" style="margin-bottom: 1.5rem">
            <h3>bookings.json (${bookings.length})</h3>
            <pre style="margin-top: 1rem; overflow-x: auto; font-size: 0.84rem">${JSON.stringify(bookings, null, 2)}</pre>
          </div>

          <div class="form-card">
            <h3>messages.json (${messages.length})</h3>
            <pre style="margin-top: 1rem; overflow-x: auto; font-size: 0.84rem">${JSON.stringify(messages, null, 2)}</pre>
          </div>
        </div>
      </body>
    </html>
  `;
}

server.listen(PORT, () => {
  console.log(`Kaarwan server + NoSQL DB running at http://localhost:${PORT}`);
});
