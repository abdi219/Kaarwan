/* Admin Panel — Manage NoSQL Bookings, Messages/Reviews & Users */

document.addEventListener("DOMContentLoaded", () => {
  const loginCard = document.getElementById("adminLoginCard");
  const dashboard = document.getElementById("adminDashboard");
  const loginForm = document.getElementById("adminLoginForm");
  const adminAlert = document.getElementById("adminAlert");
  const fillAdminBtn = document.getElementById("fillAdminBtn");
  const quickAdminBtn = document.getElementById("quickAdminBtn");
  const logoutBtn = document.getElementById("adminLogoutBtn");

  const isAdmin = sessionStorage.getItem("kaarwan_admin") === "true";
  if (isAdmin) {
    showDashboard();
  }

  if (fillAdminBtn) {
    fillAdminBtn.addEventListener("click", () => {
      document.getElementById("adminEmail").value = "admin@kaarwan.pk";
      document.getElementById("adminPassword").value = "admin123";
      adminAlert.className = "form-alert show success";
      adminAlert.textContent = "Admin credentials filled. Click Open Admin Panel.";
    });
  }

  if (quickAdminBtn) {
    quickAdminBtn.addEventListener("click", () => {
      document.getElementById("adminEmail").value = "admin@kaarwan.pk";
      document.getElementById("adminPassword").value = "admin123";
      sessionStorage.setItem("kaarwan_admin", "true");
      showDashboard();
    });
  }

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("adminEmail").value.trim().toLowerCase();
    const pass = document.getElementById("adminPassword").value;

    if (email === "admin@kaarwan.pk" && pass === "admin123") {
      sessionStorage.setItem("kaarwan_admin", "true");
      showDashboard();
    } else {
      adminAlert.className = "form-alert show error";
      adminAlert.textContent = "Wrong admin credentials. Use admin@kaarwan.pk / admin123.";
    }
  });

  logoutBtn.addEventListener("click", () => {
    sessionStorage.removeItem("kaarwan_admin");
    window.location.reload();
  });

  // Switch Admin Tabs
  const tabsWrap = document.getElementById("adminTabs");
  const panels = ["adminBookingsPanel", "adminMessagesPanel", "adminUsersPanel"];
  tabsWrap.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-panel]");
    if (!btn) return;
    tabsWrap.querySelectorAll(".profile-tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    panels.forEach((id) => {
      document.getElementById(id).style.display = id === btn.dataset.panel ? "block" : "none";
    });
  });

  async function showDashboard() {
    loginCard.style.display = "none";
    dashboard.style.display = "block";
    await loadAllData();
  }

  async function loadAllData() {
    let bookings = JSON.parse(localStorage.getItem("kaarwan_bookings") || "[]");
    let messages = JSON.parse(localStorage.getItem("kaarwan_feedbacks") || "[]");
    let users = JSON.parse(localStorage.getItem("kaarwan_users") || "[]");

    if (IS_HTTP_SERVER) {
      try {
        const [bRes, mRes, uRes] = await Promise.all([
          fetch("/api/bookings"),
          fetch("/api/messages"),
          fetch("/api/admin/users")
        ]);
        if (bRes.ok) bookings = await bRes.json();
        if (mRes.ok) messages = await mRes.json();
        if (uRes.ok) users = await uRes.json();
      } catch {
        // Fallback to LocalStorage data
      }
    }

    const totalRevenue = bookings.reduce((sum, b) => sum + Number(b.total || 0), 0);
    document.getElementById("statBookings").textContent = bookings.length;
    document.getElementById("statRevenue").textContent = `$${totalRevenue.toLocaleString()}`;
    document.getElementById("statMessages").textContent = messages.length;
    document.getElementById("statUsers").textContent = users.length;

    renderBookings(bookings);
    renderMessages(messages);
    renderUsers(users);
  }

  function renderBookings(bookings) {
    const tbody = document.getElementById("adminBookingsBody");
    if (!bookings.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center">No bookings found.</td></tr>`;
      return;
    }

    tbody.innerHTML = bookings
      .map((b) => {
        const status = b.status || "Confirmed";
        const nextStatus = status === "Confirmed" ? "Pending" : "Confirmed";
        return `
          <tr>
            <td><strong>${escapeHtml(b.ref)}</strong></td>
            <td>${escapeHtml(b.fullName)}<br /><small>${escapeHtml(b.email)}</small></td>
            <td>${escapeHtml(b.packageTitle)}</td>
            <td>${escapeHtml(b.departureDate)}</td>
            <td><strong>$${Number(b.total).toLocaleString()}</strong></td>
            <td><span class="status-badge ${status === "Pending" ? "pending" : ""}">${escapeHtml(status)}</span></td>
            <td style="display:flex; gap:0.4rem">
              <button type="button" class="btn btn-outline btn-sm" data-status-ref="${escapeHtml(b.ref)}" data-next-status="${nextStatus}">
                Set ${nextStatus}
              </button>
              <button type="button" class="btn btn-outline btn-sm" data-del-booking="${escapeHtml(b.ref)}">
                Delete
              </button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderMessages(messages) {
    const grid = document.getElementById("adminMessagesGrid");
    if (!messages.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>No messages yet</h3></div>`;
      return;
    }

    grid.innerHTML = messages
      .map(
        (m, idx) => `
        <article class="review-card">
          <div class="review-card-top">
            <strong>${escapeHtml(m.topic || "Message")} &middot; ${m.rating || 5}/5</strong>
            <span>${escapeHtml(m.date || "")}</span>
          </div>
          <p style="color: var(--ink); margin-bottom: 0.85rem">${escapeHtml(m.message)}</p>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem">
            <small><strong>${escapeHtml(m.name)}</strong> (${escapeHtml(m.email)})</small>
            <button type="button" class="btn btn-outline btn-sm" data-del-msg="${escapeHtml(m.id || String(idx))}">
              Delete
            </button>
          </div>
        </article>
      `
      )
      .join("");
  }

  function renderUsers(users) {
    const tbody = document.getElementById("adminUsersBody");
    if (!users.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center">No users registered.</td></tr>`;
      return;
    }

    tbody.innerHTML = users
      .map(
        (u) => `
        <tr>
          <td><strong>${escapeHtml(u.name)}</strong></td>
          <td>${escapeHtml(u.email)}</td>
          <td>${escapeHtml(u.phone || "—")}</td>
          <td>${Array.isArray(u.wishlist) ? u.wishlist.length : 0}</td>
          <td>${escapeHtml(u.createdAt || "2026")}</td>
        </tr>
      `
      )
      .join("");
  }

  // Handle Admin Booking Actions (Update Status / Delete)
  document.getElementById("adminBookingsBody").addEventListener("click", async (e) => {
    const statusBtn = e.target.closest("[data-status-ref]");
    if (statusBtn) {
      const ref = statusBtn.dataset.statusRef;
      const next = statusBtn.dataset.nextStatus;
      if (IS_HTTP_SERVER) {
        await fetch(`/api/bookings/${encodeURIComponent(ref)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: next })
        }).catch(() => {});
      }
      await loadAllData();
      return;
    }

    const delBtn = e.target.closest("[data-del-booking]");
    if (delBtn) {
      const ref = delBtn.dataset.delBooking;
      if (IS_HTTP_SERVER) {
        await fetch(`/api/bookings/${encodeURIComponent(ref)}`, { method: "DELETE" }).catch(() => {});
      }
      const local = JSON.parse(localStorage.getItem("kaarwan_bookings") || "[]").filter((b) => b.ref !== ref);
      localStorage.setItem("kaarwan_bookings", JSON.stringify(local));
      await loadAllData();
    }
  });

  // Handle Admin Message Delete
  document.getElementById("adminMessagesGrid").addEventListener("click", async (e) => {
    const delBtn = e.target.closest("[data-del-msg]");
    if (!delBtn) return;
    const id = delBtn.dataset.delMsg;
    if (IS_HTTP_SERVER) {
      await fetch(`/api/messages/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
    }
    const local = JSON.parse(localStorage.getItem("kaarwan_feedbacks") || "[]").filter(
      (m, i) => (m.id || String(i)) !== id
    );
    localStorage.setItem("kaarwan_feedbacks", JSON.stringify(local));
    await loadAllData();
  });
});
