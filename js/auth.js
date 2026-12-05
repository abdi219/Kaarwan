/* Authentication & Per-User Account Dashboard — NoSQL db/users.json + LocalStorage */

document.addEventListener("DOMContentLoaded", () => {
  const formsShell = document.getElementById("authFormsShell");
  const dashboard = document.getElementById("travelerDashboard");
  const currentUser = JSON.parse(localStorage.getItem("kaarwan_current_user") || "null");
  const params = new URLSearchParams(window.location.search);
  const redirectTarget = params.get("redirect");

  if (currentUser && formsShell && dashboard) {
    formsShell.style.display = "none";
    dashboard.style.display = "block";
    renderTravelerDashboard(currentUser);
    return;
  }

  const tabLogin = document.getElementById("tabLogin");
  const tabRegister = document.getElementById("tabRegister");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const authAlert = document.getElementById("authAlert");
  const fillDemoBtn = document.getElementById("fillDemoBtn");
  const instantDemoBtn = document.getElementById("instantDemoBtn");
  const regPasswordInput = document.getElementById("regPassword");
  const strengthBar = document.getElementById("strengthBar");
  const strengthText = document.getElementById("strengthText");

  if (!loginForm || !registerForm) return;

  function showAlert(type, message) {
    authAlert.className = `form-alert show ${type}`;
    authAlert.textContent = message;
  }

  function clearAlert() {
    authAlert.className = "form-alert";
    authAlert.textContent = "";
  }

  function finishSignIn(user, welcomeMsg) {
    const cleanUser = {
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      wishlist: Array.isArray(user.wishlist) ? user.wishlist : [],
      createdAt: user.createdAt || new Date().toISOString().split("T")[0]
    };
    localStorage.setItem("kaarwan_current_user", JSON.stringify(cleanUser));
    showAlert("success", welcomeMsg);
    setTimeout(() => {
      window.location.href = redirectTarget || "auth.html";
    }, 550);
  }

  // Show / Hide Password toggle
  document.querySelectorAll("[data-toggle-pass]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.togglePass);
      if (!input) return;
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      btn.textContent = showing ? "Show" : "Hide";
    });
  });

  // Live Password Strength Meter
  if (regPasswordInput && strengthBar && strengthText) {
    regPasswordInput.addEventListener("input", () => {
      const val = regPasswordInput.value;
      if (!val) {
        strengthBar.style.width = "0%";
        strengthText.textContent = "";
        return;
      }
      let score = 0;
      if (val.length >= 6) score++;
      if (/[0-9]/.test(val)) score++;
      if (/[A-Z]/.test(val) || /[^A-Za-z0-9]/.test(val)) score++;

      if (score <= 1) {
        strengthBar.style.width = "33%";
        strengthBar.style.backgroundColor = "#b83b3b";
        strengthText.textContent = "Weak password — try adding numbers.";
      } else if (score === 2) {
        strengthBar.style.width = "66%";
        strengthBar.style.backgroundColor = "#d9822b";
        strengthText.textContent = "Medium password — good to go.";
      } else {
        strengthBar.style.width = "100%";
        strengthBar.style.backgroundColor = "#226042";
        strengthText.textContent = "Strong password.";
      }
    });
  }

  if (fillDemoBtn) {
    fillDemoBtn.addEventListener("click", () => {
      document.getElementById("loginEmail").value = "abdullah@kaarwan.pk";
      document.getElementById("loginPassword").value = "travel123";
      showAlert("success", "Demo details filled. Click Sign In to continue.");
    });
  }

  if (instantDemoBtn) {
    instantDemoBtn.addEventListener("click", () => {
      document.getElementById("loginEmail").value = "abdullah@kaarwan.pk";
      document.getElementById("loginPassword").value = "travel123";
      loginForm.requestSubmit();
    });
  }

  tabLogin.addEventListener("click", () => {
    tabLogin.classList.add("active");
    tabRegister.classList.remove("active");
    loginForm.style.display = "block";
    registerForm.style.display = "none";
    clearAlert();
  });

  tabRegister.addEventListener("click", () => {
    tabRegister.classList.add("active");
    tabLogin.classList.remove("active");
    registerForm.style.display = "block";
    loginForm.style.display = "none";
    clearAlert();
  });

  /* Sign Up Submit (Always Starts With 0 Saved Places & 0 Bookings) */
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert();
    ["errRegName", "errRegEmail", "errRegPassword", "errRegConfirm"].forEach((id) => {
      document.getElementById(id).textContent = "";
    });

    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = regPasswordInput.value;
    const confirm = document.getElementById("regConfirm").value;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    let valid = true;
    if (name.length < 2) {
      document.getElementById("errRegName").textContent = "Please enter your full name.";
      valid = false;
    }
    if (!emailPattern.test(email)) {
      document.getElementById("errRegEmail").textContent = "Please enter a valid email.";
      valid = false;
    }
    if (password.length < 6) {
      document.getElementById("errRegPassword").textContent = "Password must be at least 6 characters.";
      valid = false;
    }
    if (password !== confirm) {
      document.getElementById("errRegConfirm").textContent = "Passwords do not match.";
      valid = false;
    }
    if (!valid) return;

    if (IS_HTTP_SERVER) {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password })
        });
        if (res.status !== 404 && res.status !== 405) {
          const data = await res.json();
          if (!res.ok) {
            showAlert("error", data.error || "Could not create account.");
            return;
          }
          return finishSignIn(data.user, `Welcome, ${name}! Your new account is ready.`);
        }
      } catch {
        // Fallback to LocalStorage below
      }
    }

    const users = JSON.parse(localStorage.getItem("kaarwan_users") || "[]");
    if (users.some((u) => u.email === email)) {
      showAlert("error", "An account with this email already exists. Please sign in.");
      return;
    }
    const newUser = {
      name,
      email,
      phone: "",
      password,
      wishlist: [],
      createdAt: new Date().toISOString().split("T")[0]
    };
    users.push(newUser);
    localStorage.setItem("kaarwan_users", JSON.stringify(users));
    finishSignIn(newUser, `Welcome, ${name}! Your new account is ready.`);
  });

  /* Sign In Submit */
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAlert();
    document.getElementById("errLoginEmail").textContent = "";
    document.getElementById("errLoginPassword").textContent = "";

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    let valid = true;
    if (!email) {
      document.getElementById("errLoginEmail").textContent = "Please enter your email.";
      valid = false;
    }
    if (!password) {
      document.getElementById("errLoginPassword").textContent = "Please enter your password.";
      valid = false;
    }
    if (!valid) return;

    // Allow signing into Admin Panel directly from the main Sign In page too
    if (email === "admin@kaarwan.pk" && password === "admin123") {
      sessionStorage.setItem("kaarwan_admin", "true");
      showAlert("success", "Signed in as Admin! Opening Admin Panel...");
      setTimeout(() => {
        window.location.href = "admin.html";
      }, 500);
      return;
    }

    if (IS_HTTP_SERVER) {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        if (res.status !== 404 && res.status !== 405) {
          const data = await res.json();
          if (!res.ok) {
            showAlert("error", data.error || "Wrong email or password.");
            return;
          }
          return finishSignIn(data.user, `Welcome back, ${data.user.name}!`);
        }
      } catch {
        // Fallback to LocalStorage below
      }
    }

    const users = JSON.parse(localStorage.getItem("kaarwan_users") || "[]");
    const matched = users.find((u) => u.email === email && u.password === password);
    if (!matched) {
      showAlert("error", "Wrong email or password. Try Quick Demo Login or create an account.");
      return;
    }
    finishSignIn(matched, `Welcome back, ${matched.name}!`);
  });
});

/* ---------- Logged-In Account Dashboard (Strictly Per-User Data) ---------- */
async function renderTravelerDashboard(user) {
  document.getElementById("dashAvatar").textContent = (user.name || "U")[0].toUpperCase();
  document.getElementById("dashUserName").textContent = `Welcome, ${user.name}`;
  document.getElementById("dashUserEmail").textContent = user.email;
  document.getElementById("dashMemberSince").textContent = (user.createdAt || "2026").slice(0, 4);

  document.getElementById("dashLogoutBtn").addEventListener("click", () => {
    localStorage.removeItem("kaarwan_current_user");
    window.location.reload();
  });

  // Sidebar Navigation Tabs
  const tabsWrap = document.getElementById("profileTabs");
  const panels = ["panelBookings", "panelSaved", "panelSettings"];
  tabsWrap.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-panel]");
    if (!btn) return;
    tabsWrap.querySelectorAll(".profile-nav-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    panels.forEach((id) => {
      document.getElementById(id).style.display = id === btn.dataset.panel ? "block" : "none";
    });
  });

  // Render THIS User's Saved Places (Clean 2-Column Compact Cards)
  function renderSavedPlaces() {
    const freshUser = getCurrentUser() || user;
    const wishlistIds = Array.isArray(freshUser.wishlist) ? freshUser.wishlist : [];
    const savedPkgs = TOUR_PACKAGES.filter((p) => wishlistIds.includes(p.id));
    document.getElementById("dashSavedCount").textContent = savedPkgs.length;
    const wishlistGrid = document.getElementById("dashWishlistGrid");

    if (savedPkgs.length === 0) {
      wishlistGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1">
          <h3>No saved places yet</h3>
          <p style="margin-top: 0.4rem">
            Click "Save" on any trip in <a href="packages.html" class="text-link">Packages</a> to keep it here.
          </p>
        </div>
      `;
      return;
    }

    wishlistGrid.innerHTML = savedPkgs
      .map(
        (pkg) => `
        <article class="saved-place-card">
          <div class="saved-place-media">
            <img src="${pkg.image}" alt="${pkg.title}" loading="lazy" />
          </div>
          <div class="saved-place-body">
            <div class="saved-place-meta">
              <span>${pkg.region}</span>
              <span>${pkg.duration}</span>
            </div>
            <h4>${pkg.title}</h4>
            <div class="saved-place-footer">
              <span class="saved-place-price">$${pkg.price.toLocaleString()}</span>
              <div class="saved-place-actions">
                <button type="button" class="btn btn-outline btn-sm" data-view-pkg="${pkg.id}">
                  Plan
                </button>
                <a href="booking.html?package=${pkg.id}" class="btn btn-primary btn-sm">
                  Book
                </a>
                <button type="button" class="btn btn-outline btn-sm" data-remove-saved="${pkg.id}">
                  Remove
                </button>
              </div>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  renderSavedPlaces();

  document.getElementById("dashWishlistGrid").addEventListener("click", (e) => {
    const rmBtn = e.target.closest("[data-remove-saved]");
    if (!rmBtn) return;
    toggleWishlist(rmBtn.dataset.removeSaved);
    renderSavedPlaces();
  });

  // Load ONLY THIS User's Bookings (filtered by user.email)
  let bookings = JSON.parse(localStorage.getItem("kaarwan_bookings") || "[]").filter(
    (b) => (b.userEmail || b.email || "").toLowerCase() === user.email.toLowerCase()
  );

  if (IS_HTTP_SERVER) {
    try {
      const res = await fetch(`/api/bookings?email=${encodeURIComponent(user.email)}`);
      if (res.ok) bookings = await res.json();
    } catch {
      // Keep per-user LocalStorage list
    }
  }

  const bookingsList = document.getElementById("dashBookingsList");
  document.getElementById("dashBookingCount").textContent = bookings.length;

  if (bookings.length === 0) {
    bookingsList.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1">
        <h3>No booked trips yet</h3>
        <p style="margin-top: 0.4rem">
          Ready to travel? <a href="booking.html" class="text-link">Book your first trip &rarr;</a>
        </p>
      </div>
    `;
  } else {
    bookingsList.innerHTML = bookings
      .map((b) => {
        const status = b.status || "Confirmed";
        return `
        <article class="booking-item">
          <div class="booking-item-top">
            <div>
              <span class="booking-ref">${escapeHtml(b.ref)}</span>
              <span class="status-badge ${status === "Pending" ? "pending" : ""}" style="margin-left: 0.45rem">
                ${escapeHtml(status)}
              </span>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-dash-cancel="${escapeHtml(b.ref)}">
              Cancel
            </button>
          </div>
          <h3>${escapeHtml(b.packageTitle)}</h3>
          <p>
            <strong>Date:</strong> ${escapeHtml(b.departureDate)} &middot;
            ${b.adults} Adult(s)${b.children > 0 ? `, ${b.children} Child(ren)` : ""}<br />
            <strong>Hotel:</strong> ${escapeHtml(b.tier)} &middot;
            <strong>Total:</strong> $${Number(b.total).toLocaleString()}
          </p>
        </article>
      `;
      })
      .join("");

    bookingsList.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-dash-cancel]");
      if (!btn) return;
      const ref = btn.dataset.dashCancel;
      const updated = JSON.parse(localStorage.getItem("kaarwan_bookings") || "[]").filter(
        (b) => b.ref !== ref
      );
      localStorage.setItem("kaarwan_bookings", JSON.stringify(updated));
      if (IS_HTTP_SERVER) {
        try {
          await fetch(`/api/bookings/${encodeURIComponent(ref)}`, { method: "DELETE" });
        } catch {}
      }
      window.location.reload();
    });
  }

  // Account Settings Form
  const profName = document.getElementById("profName");
  const profEmail = document.getElementById("profEmail");
  const profPhone = document.getElementById("profPhone");
  const profAlert = document.getElementById("profileAlert");
  const profForm = document.getElementById("profileSettingsForm");

  profName.value = user.name || "";
  profEmail.value = user.email || "";
  profPhone.value = user.phone || "";

  profForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const newName = profName.value.trim();
    const newPhone = profPhone.value.trim();
    if (newName.length < 2) {
      profAlert.className = "form-alert show error";
      profAlert.textContent = "Please enter a valid name.";
      return;
    }

    user.name = newName;
    user.phone = newPhone;
    localStorage.setItem("kaarwan_current_user", JSON.stringify(user));

    const users = JSON.parse(localStorage.getItem("kaarwan_users") || "[]");
    const stored = users.find((u) => u.email === user.email);
    if (stored) {
      stored.name = newName;
      stored.phone = newPhone;
      localStorage.setItem("kaarwan_users", JSON.stringify(users));
    }

    if (IS_HTTP_SERVER) {
      try {
        await fetch("/api/auth/update-profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: user.email, name: newName, phone: newPhone })
        });
      } catch {}
    }

    profAlert.className = "form-alert show success";
    profAlert.textContent = "Account details updated successfully.";
    document.getElementById("dashUserName").textContent = `Welcome, ${newName}`;
    document.getElementById("dashAvatar").textContent = newName[0].toUpperCase();
    renderAuthNav();
  });
}
