/* Booking Page — Live Summary, Validation & NoSQL db/bookings.json Integration */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("bookingForm");
  const pkgSelect = document.getElementById("bookPackage");
  const dateInput = document.getElementById("bookDate");
  const tierSelect = document.getElementById("bookTier");
  const adultsInput = document.getElementById("bookAdults");
  const childrenInput = document.getElementById("bookChildren");
  const nameInput = document.getElementById("bookName");
  const emailInput = document.getElementById("bookEmail");
  const phoneInput = document.getElementById("bookPhone");
  const notesInput = document.getElementById("bookNotes");
  const alertBox = document.getElementById("bookingAlert");
  const savedList = document.getElementById("savedBookingsList");

  if (!form) return;

  pkgSelect.innerHTML = TOUR_PACKAGES.map(
    (pkg) => `<option value="${pkg.id}">${pkg.title} — $${pkg.price}/person</option>`
  ).join("");

  dateInput.min = new Date().toISOString().split("T")[0];

  const params = new URLSearchParams(window.location.search);
  if (params.get("package") && TOUR_PACKAGES.some((p) => p.id === params.get("package"))) {
    pkgSelect.value = params.get("package");
  }
  if (params.get("adults")) adultsInput.value = params.get("adults");
  if (params.get("children")) childrenInput.value = params.get("children");

  const currentUser = JSON.parse(localStorage.getItem("kaarwan_current_user") || "null");
  const guestView = document.getElementById("bookingGuestView");
  const memberView = document.getElementById("bookingMemberView");
  const savedSection = document.getElementById("saved-bookings");
  const guestSignInLink = document.getElementById("guestSignInLink");
  const guestNote = document.getElementById("guestSelectedPkgNote");
  const authGate = document.getElementById("bookingAuthGate");
  const submitBtn = document.getElementById("bookingSubmitBtn");

  // Show clean full-card sign-in screen when signed out; unlock booking form when signed in
  if (!currentUser) {
    if (guestView) guestView.style.display = "block";
    if (memberView) memberView.style.display = "none";
    if (savedSection) savedSection.style.display = "none";
    const chosenPkg = TOUR_PACKAGES.find((p) => p.id === pkgSelect.value);
    if (guestNote && chosenPkg && params.get("package")) {
      guestNote.textContent = `Sign in or create a free account to book "${chosenPkg.title}" ($${chosenPkg.price}/person). You will return right here automatically.`;
    }
    if (guestSignInLink) {
      const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
      guestSignInLink.href = `auth.html?redirect=${returnUrl}`;
    }
    return;
  } else {
    if (guestView) guestView.style.display = "none";
    if (memberView) memberView.style.display = "grid";
    if (savedSection) savedSection.style.display = "block";
    if (authGate) authGate.style.display = "none";
    if (submitBtn) submitBtn.style.display = "inline-flex";
    nameInput.value = currentUser.name;
    emailInput.value = currentUser.email;
    if (currentUser.phone) phoneInput.value = currentUser.phone;
  }

  function calculateTotal() {
    const pkg = TOUR_PACKAGES.find((p) => p.id === pkgSelect.value) || TOUR_PACKAGES[0];
    const mult = parseFloat(tierSelect.value) || 1;
    const adults = Math.max(1, parseInt(adultsInput.value, 10) || 1);
    const children = Math.max(0, parseInt(childrenInput.value, 10) || 0);
    const total = Math.round(adults * pkg.price * mult + children * pkg.price * mult * 0.7);
    return { pkg, adults, children, total };
  }

  function updateSummary() {
    const { pkg, adults, children, total } = calculateTotal();
    const tierLabel = tierSelect.options[tierSelect.selectedIndex].text.split("(")[0].trim();

    document.getElementById("summaryImg").src = pkg.image;
    document.getElementById("summaryRegion").textContent = pkg.region;
    document.getElementById("summaryTitle").textContent = pkg.title;
    document.getElementById("summaryDuration").textContent = pkg.duration;
    document.getElementById("sumAdults").textContent = adults;
    document.getElementById("sumChildren").textContent = children;
    document.getElementById("sumTier").textContent = tierLabel;
    document.getElementById("sumDate").textContent = dateInput.value || "Not selected";
    document.getElementById("sumTotal").textContent = `$${total.toLocaleString()}`;
  }

  [pkgSelect, dateInput, tierSelect, adultsInput, childrenInput].forEach((el) => {
    el.addEventListener("input", updateSummary);
    el.addEventListener("change", updateSummary);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alertBox.className = "form-alert show error";
      alertBox.textContent = "Please sign in first to book your trip.";
      return;
    }

    ["errBookDate", "errBookName", "errBookEmail", "errBookPhone"].forEach((id) => {
      document.getElementById(id).textContent = "";
    });

    let valid = true;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!dateInput.value) {
      document.getElementById("errBookDate").textContent = "Please choose a departure date.";
      valid = false;
    }
    if (nameInput.value.trim().length < 2) {
      document.getElementById("errBookName").textContent = "Please enter your full name.";
      valid = false;
    }
    if (!emailPattern.test(emailInput.value.trim())) {
      document.getElementById("errBookEmail").textContent = "Please enter a valid email address.";
      valid = false;
    }
    if (phoneInput.value.trim().length < 7) {
      document.getElementById("errBookPhone").textContent = "Please enter a contact phone number.";
      valid = false;
    }
    if (!valid) return;

    const { pkg, adults, children, total } = calculateTotal();
    const booking = {
      ref: "KRW-" + Math.floor(1000 + Math.random() * 9000),
      userEmail: currentUser.email,
      packageId: pkg.id,
      packageTitle: pkg.title,
      departureDate: dateInput.value,
      adults,
      children,
      tier: tierSelect.options[tierSelect.selectedIndex].text.split("(")[0].trim(),
      fullName: nameInput.value.trim(),
      email: emailInput.value.trim(),
      phone: phoneInput.value.trim(),
      notes: notesInput.value.trim(),
      total,
      createdAt: new Date().toISOString().split("T")[0]
    };

    // Save locally + persist to NoSQL db/bookings.json when server is running
    const localBookings = JSON.parse(localStorage.getItem("kaarwan_bookings") || "[]");
    localBookings.unshift(booking);
    localStorage.setItem("kaarwan_bookings", JSON.stringify(localBookings));

    if (IS_HTTP_SERVER) {
      try {
        await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(booking)
        });
      } catch {
        // Already saved in LocalStorage
      }
    }

    alertBox.className = "form-alert show success";
    alertBox.textContent = `Booking confirmed! Reference ${booking.ref} for ${booking.packageTitle} ($${booking.total.toLocaleString()}) has been saved.`;

    form.reset();
    if (currentUser) {
      nameInput.value = currentUser.name;
      emailInput.value = currentUser.email;
    }
    updateSummary();
    renderSavedBookings();
  });

  async function renderSavedBookings() {
    if (!currentUser) {
      savedList.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1">
          <h3>Sign in to view your bookings</h3>
          <p style="margin-top: 0.4rem">
            Your booked trips are private to your account.
            <a href="auth.html?redirect=booking.html" class="text-link">Sign in &rarr;</a>
          </p>
        </div>
      `;
      return;
    }

    let bookings = JSON.parse(localStorage.getItem("kaarwan_bookings") || "[]").filter(
      (b) => (b.userEmail || b.email || "").toLowerCase() === currentUser.email.toLowerCase()
    );

    if (IS_HTTP_SERVER) {
      try {
        const res = await fetch(`/api/bookings?email=${encodeURIComponent(currentUser.email)}`);
        if (res.ok) bookings = await res.json();
      } catch {
        // Keep per-user LocalStorage fallback
      }
    }

    if (bookings.length === 0) {
      savedList.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1">
          <h3>No bookings saved yet</h3>
          <p style="margin-top: 0.4rem">Complete the form above to reserve your first trip.</p>
        </div>
      `;
      return;
    }

    savedList.innerHTML = bookings
      .map(
        (b) => `
        <article class="booking-item">
          <div class="booking-item-top">
            <span class="booking-ref">${escapeHtml(b.ref)}</span>
            <button type="button" class="btn btn-outline btn-sm" data-cancel-ref="${escapeHtml(b.ref)}">
              Cancel
            </button>
          </div>
          <h3>${escapeHtml(b.packageTitle)}</h3>
          <p>
            <strong>Traveler:</strong> ${escapeHtml(b.fullName)} (${escapeHtml(b.email)})<br />
            <strong>Departure:</strong> ${escapeHtml(b.departureDate)} &middot;
            ${b.adults} Adult(s)${b.children > 0 ? `, ${b.children} Child(ren)` : ""}<br />
            <strong>Stay Tier:</strong> ${escapeHtml(b.tier)} &middot;
            <strong>Total:</strong> $${Number(b.total).toLocaleString()}
          </p>
        </article>
      `
      )
      .join("");
  }

  savedList.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-cancel-ref]");
    if (!btn) return;
    const ref = btn.dataset.cancelRef;

    const updated = JSON.parse(localStorage.getItem("kaarwan_bookings") || "[]").filter(
      (b) => b.ref !== ref
    );
    localStorage.setItem("kaarwan_bookings", JSON.stringify(updated));

    if (IS_HTTP_SERVER) {
      try {
        await fetch(`/api/bookings/${encodeURIComponent(ref)}`, { method: "DELETE" });
      } catch {
        // Ignore if offline
      }
    }
    renderSavedBookings();
  });

  updateSummary();
  renderSavedBookings();
});
