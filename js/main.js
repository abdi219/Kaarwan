/* Shared Navigation, Demo Account (Abdullah), Wishlist, Modal & Landing Modules */

const IS_HTTP_SERVER = window.location.protocol.startsWith("http");

document.addEventListener("DOMContentLoaded", () => {
  seedDemoAccount();
  initNavigation();
  renderAuthNav();
  initModal();
  initWishlistEvents();

  // Landing page modules
  initSeamlessHeroVideo();
  initPinterestGallery();
  initSpotlight();
  initConciergeEstimator();
  initScrollReveal();
});

/* ---------- Seed Demo Account (Abdullah) with Per-User Data Only ---------- */
function seedDemoAccount() {
  const users = JSON.parse(localStorage.getItem("kaarwan_users") || "[]");
  if (!users.some((u) => u.email === "abdullah@kaarwan.pk")) {
    users.push({
      name: "Abdullah Professional",
      email: "abdullah@kaarwan.pk",
      phone: "+92 300 4128901",
      password: "travel123",
      wishlist: ["hunza", "kyoto"],
      createdAt: "2026-09-01"
    });
    localStorage.setItem("kaarwan_users", JSON.stringify(users));
  }

  // Seed one sample booking owned strictly by abdullah@kaarwan.pk
  if (localStorage.getItem("kaarwan_bookings") === null) {
    const sampleBookings = [
      {
        ref: "KRW-2048",
        userEmail: "abdullah@kaarwan.pk",
        packageId: "hunza",
        packageTitle: "Hunza Valley & Attabad Lake",
        departureDate: "2026-10-14",
        adults: 2,
        children: 0,
        tier: "Deluxe Hotel",
        fullName: "Abdullah Professional",
        email: "abdullah@kaarwan.pk",
        phone: "+92 300 4128901",
        notes: "Mountain-facing room overlooking Rakaposhi if available.",
        total: 1200,
        createdAt: "2026-09-15"
      }
    ];
    localStorage.setItem("kaarwan_bookings", JSON.stringify(sampleBookings));
  }
}

/* ---------- Simple Toast Notification ---------- */
function showToast(message) {
  let toast = document.getElementById("kaarwanToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "kaarwanToast";
    toast.className = "toast-notice";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ---------- Per-Account Wishlist Helpers ---------- */
function getCurrentUser() {
  return JSON.parse(localStorage.getItem("kaarwan_current_user") || "null");
}

function getWishlist() {
  const user = getCurrentUser();
  if (!user) return [];
  return Array.isArray(user.wishlist) ? user.wishlist : [];
}

function toggleWishlist(pkgId) {
  const user = getCurrentUser();
  if (!user) {
    showToast("Please sign in to save your favorite places.");
    return null;
  }

  const list = Array.isArray(user.wishlist) ? [...user.wishlist] : [];
  const idx = list.indexOf(pkgId);
  if (idx === -1) list.push(pkgId);
  else list.splice(idx, 1);

  user.wishlist = list;
  localStorage.setItem("kaarwan_current_user", JSON.stringify(user));

  // Update the matching user in local kaarwan_users list
  const users = JSON.parse(localStorage.getItem("kaarwan_users") || "[]");
  const stored = users.find((u) => u.email === user.email);
  if (stored) {
    stored.wishlist = list;
    localStorage.setItem("kaarwan_users", JSON.stringify(users));
  }

  // Sync to NoSQL backend db/users.json
  if (IS_HTTP_SERVER) {
    fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, wishlist: list })
    }).catch(() => {});
  }

  const saved = list.includes(pkgId);
  showToast(saved ? "Saved to your account." : "Removed from saved places.");
  return saved;
}

function initWishlistEvents() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-save-pkg]");
    if (!btn) return;
    e.stopPropagation();

    const pkgId = btn.dataset.savePkg;
    const isSaved = toggleWishlist(pkgId);
    if (isSaved === null) return;

    document.querySelectorAll(`[data-save-pkg="${pkgId}"]`).forEach((el) => {
      el.classList.toggle("saved", isSaved);
      el.textContent = isSaved ? "Saved" : "Save";
    });
  });
}

/* ---------- Responsive Navbar & Sticky Scroll ---------- */
function initNavigation() {
  const header = document.getElementById("siteHeader");
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  if (header && header.classList.contains("transparent")) {
    const onScroll = () => {
      header.classList.toggle("scrolled", window.scrollY > 40);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
  }
}

/* ---------- Auth Status & Member-Only Nav Links ---------- */
function renderAuthNav() {
  const navAuthArea = document.getElementById("navAuthArea");
  const currentUser = getCurrentUser();

  // Show "Book a Trip" in navbar only when user is signed in
  document.querySelectorAll(".auth-only-link").forEach((link) => {
    link.style.display = currentUser ? "inline-block" : "none";
  });

  if (!navAuthArea || !currentUser) return;

  const firstName = currentUser.name.split(" ")[0];
  navAuthArea.innerHTML = `
    <div class="user-pill">
      <a href="auth.html">${escapeHtml(firstName)} &middot; Profile</a>
      <button type="button" class="logout-btn" id="logoutBtn">Logout</button>
    </div>
  `;

  document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("kaarwan_current_user");
    window.location.href = "index.html";
  });
}

/* ---------- Seamless Crossfade Dual-Video Hero Loop ---------- */
function initSeamlessHeroVideo() {
  const vidA = document.getElementById("heroVideoA");
  const vidB = document.getElementById("heroVideoB");
  if (!vidA || !vidB) return;

  let active = vidA;
  let standby = vidB;
  let isCrossfading = false;
  const FADE_LEAD_SECONDS = 1.4;

  function checkLoop() {
    if (
      !isCrossfading &&
      active.duration &&
      active.currentTime >= active.duration - FADE_LEAD_SECONDS
    ) {
      isCrossfading = true;
      standby.currentTime = 0;
      standby.play().catch(() => {});

      // Crossfade opacity smoothly
      standby.classList.remove("is-hidden");
      active.classList.add("is-hidden");

      const prev = active;
      active = standby;
      standby = prev;

      setTimeout(() => {
        standby.pause();
        standby.currentTime = 0;
        isCrossfading = false;
      }, 1300);
    }
    requestAnimationFrame(checkLoop);
  }

  vidA.play().catch(() => {});
  requestAnimationFrame(checkLoop);
}

/* ---------- Pinterest-Style Irregular Organic City Gallery ---------- */
function initPinterestGallery() {
  const gallery = document.getElementById("pinterestGallery");
  const filterWrap = document.getElementById("galleryFilters");
  if (!gallery) return;

  const shapes = [
    "shape-arch",
    "shape-petal",
    "shape-capsule",
    "shape-leaf",
    "shape-dome",
    "shape-pillow"
  ];

  let activeCat = "all";

  function renderGallery() {
    const items =
      activeCat === "all"
        ? TOUR_PACKAGES
        : TOUR_PACKAGES.filter((pkg) => pkg.category === activeCat);

    gallery.innerHTML = items
      .map((pkg, idx) => {
        const shapeClass = shapes[idx % shapes.length];
        const saved = getWishlist().includes(pkg.id);
        return `
          <article class="city-frame ${shapeClass}" data-view-pkg="${pkg.id}">
            <img src="${pkg.image}" alt="${pkg.title}" loading="lazy" />
            <div class="city-scrim"></div>
            <div class="card-overlay-top">
              <span class="card-tag">${pkg.category}</span>
              <button
                type="button"
                class="save-btn ${saved ? "saved" : ""}"
                data-save-pkg="${pkg.id}"
              >
                ${saved ? "Saved" : "Save"}
              </button>
            </div>
            <div class="city-caption">
              <div>
                <h3>${pkg.title.split("&")[0].trim()}</h3>
                <span>${pkg.region} &middot; ${pkg.duration}</span>
              </div>
              <span class="city-price-tag">$${pkg.price.toLocaleString()}</span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  if (filterWrap) {
    filterWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      activeCat = btn.dataset.cat;
      filterWrap.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderGallery();
    });
  }

  renderGallery();
}

/* ---------- Soft Scroll Reveal ---------- */
function initScrollReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;
  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  els.forEach((el) => obs.observe(el));
}

/* ---------- Reusable Package Card Markup ---------- */
function createPackageCardHTML(pkg) {
  const saved = getWishlist().includes(pkg.id);
  return `
    <article class="package-card">
      <div class="card-media">
        <img src="${pkg.image}" alt="${pkg.title}" loading="lazy" />
        <div class="card-overlay-top">
          <span class="card-tag">${pkg.category}</span>
          <button
            type="button"
            class="save-btn ${saved ? "saved" : ""}"
            data-save-pkg="${pkg.id}"
          >
            ${saved ? "Saved" : "Save"}
          </button>
        </div>
      </div>
      <div class="card-body">
        <div class="card-meta">
          <span>${pkg.region}</span>
          <span>${pkg.duration}</span>
        </div>
        <h3>${pkg.title}</h3>
        <p>${pkg.summary}</p>
        <div class="card-footer">
          <div class="card-price">
            $${pkg.price.toLocaleString()}
            <small>per person</small>
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-outline btn-sm" data-view-pkg="${pkg.id}">
              Itinerary
            </button>
            <a href="booking.html?package=${pkg.id}" class="btn btn-primary btn-sm">
              Book
            </a>
          </div>
        </div>
      </div>
    </article>
  `;
}

/* ---------- Package Quick-View Modal ---------- */
function initModal() {
  const modal = document.getElementById("packageModal");
  const closeBtn = document.getElementById("closeModalBtn");
  if (!modal) return;

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-save-pkg]")) return;
    const trigger = event.target.closest("[data-view-pkg]");
    if (!trigger) return;

    const pkg = TOUR_PACKAGES.find((item) => item.id === trigger.dataset.viewPkg);
    if (!pkg) return;

    document.getElementById("modalImg").src = pkg.image;
    document.getElementById("modalImg").alt = pkg.title;
    document.getElementById("modalRegion").textContent = `${pkg.region} · ${pkg.duration}`;
    document.getElementById("modalTitle").textContent = pkg.title;
    document.getElementById("modalDesc").textContent = pkg.summary;
    document.getElementById("modalPrice").textContent = `$${pkg.price.toLocaleString()}`;
    document.getElementById("modalBookBtn").href = `booking.html?package=${pkg.id}`;

    const itineraryEl = document.getElementById("modalItinerary");
    itineraryEl.innerHTML = pkg.itinerary
      .map((line) => {
        const parts = line.split(":");
        return `<li><strong>${parts[0]}:</strong>${parts.slice(1).join(":")}</li>`;
      })
      .join("");

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  });

  const closeModal = () => {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  };

  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
  });
}

/* ---------- Interactive Destination Spotlight ---------- */
function initSpotlight() {
  const tabsWrap = document.getElementById("spotlightTabs");
  if (!tabsWrap) return;

  const tabs = tabsWrap.querySelectorAll(".atlas-item");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const pkg = TOUR_PACKAGES.find((item) => item.id === tab.dataset.id);
      if (!pkg) return;

      tabs.forEach((btn) => btn.classList.remove("active"));
      tab.classList.add("active");

      const img = document.getElementById("spotlightImg");
      img.style.opacity = "0.35";
      setTimeout(() => {
        img.src = pkg.image;
        img.alt = pkg.title;
        img.style.opacity = "1";
      }, 140);

      document.getElementById("spotlightRegion").textContent = pkg.region;
      document.getElementById("spotlightTitle").textContent = pkg.title;
      document.getElementById("spotlightDesc").textContent = pkg.summary;
      document.getElementById("spotlightDuration").textContent = pkg.duration;
      document.getElementById("spotlightSeason").textContent = pkg.season;
      document.getElementById("spotlightPrice").textContent = `$${pkg.price.toLocaleString()} / person`;
      document.getElementById("spotlightBookLink").href = `booking.html?package=${pkg.id}`;
    });
  });
}

/* ---------- Interactive Trip Cost Estimator (Week 10 JS Calculator) ---------- */
function initConciergeEstimator() {
  const destPicker = document.getElementById("destPicker");
  if (!destPicker) return;

  let selectedPkg = TOUR_PACKAGES[0];
  let tierMult = 1;
  let tierLabel = "Boutique Stay";
  let adults = 2;
  let children = 0;

  destPicker.innerHTML = TOUR_PACKAGES.map(
    (pkg, i) => `
      <button type="button" class="dest-chip ${i === 0 ? "active" : ""}" data-pkg-id="${pkg.id}">
        <img src="${pkg.image}" alt="${pkg.title}" />
        <div>
          <span>${pkg.title.split("&")[0].trim()}</span>
          <small>$${pkg.price.toLocaleString()} &middot; ${pkg.days}d</small>
        </div>
      </button>
    `
  ).join("");

  destPicker.addEventListener("click", (e) => {
    const chip = e.target.closest(".dest-chip");
    if (!chip) return;
    selectedPkg = TOUR_PACKAGES.find((p) => p.id === chip.dataset.pkgId) || TOUR_PACKAGES[0];
    destPicker.querySelectorAll(".dest-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    updateLedger();
  });

  const tierButtons = document.querySelectorAll("#tierPicker .tier-btn");
  tierButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tierMult = parseFloat(btn.dataset.mult);
      tierLabel = btn.dataset.label;
      tierButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      updateLedger();
    });
  });

  document.querySelectorAll("[data-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dir = parseInt(btn.dataset.dir, 10);
      if (btn.dataset.step === "adults") {
        adults = Math.max(1, Math.min(12, adults + dir));
        document.getElementById("countAdults").textContent = adults;
      } else {
        children = Math.max(0, Math.min(8, children + dir));
        document.getElementById("countChildren").textContent = children;
      }
      updateLedger();
    });
  });

  const addonBoxes = document.querySelectorAll(".calc-addon");
  addonBoxes.forEach((box) => box.addEventListener("change", updateLedger));

  function updateLedger() {
    const adultRate = Math.round(selectedPkg.price * tierMult);
    const childRate = Math.round(adultRate * 0.7);
    const subtotal = adults * adultRate + children * childRate;
    const addonsTotal = Array.from(addonBoxes).reduce(
      (sum, box) => sum + (box.checked ? parseInt(box.value, 10) : 0),
      0
    );
    const grandTotal = subtotal + addonsTotal;

    document.getElementById("estPkgName").textContent = selectedPkg.title;
    document.getElementById("estTierName").textContent = tierLabel;
    document.getElementById("estPerAdult").textContent = `$${adultRate.toLocaleString()}`;
    document.getElementById("estBase").textContent = `$${subtotal.toLocaleString()}`;
    document.getElementById("estAddons").textContent = `$${addonsTotal.toLocaleString()}`;
    document.getElementById("estTotal").textContent = `$${grandTotal.toLocaleString()}`;
    document.getElementById("estBookBtn").href = `booking.html?package=${selectedPkg.id}&adults=${adults}&children=${children}`;
  }

  updateLedger();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
