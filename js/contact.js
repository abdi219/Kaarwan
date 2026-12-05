/* Contact & Feedback Page — Validation, Rating, NoSQL Save & Live Reviews */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contactForm");
  const messageInput = document.getElementById("contactMessage");
  const charCount = document.getElementById("charCount");
  const ratingButtons = document.querySelectorAll("#ratingGroup .rating-btn");
  const alertBox = document.getElementById("contactAlert");
  const reviewsGrid = document.getElementById("liveReviewsGrid");

  if (!form) return;

  // Auto-fill name/email if signed in
  const currentUser = JSON.parse(localStorage.getItem("kaarwan_current_user") || "null");
  if (currentUser) {
    document.getElementById("contactName").value = currentUser.name;
    document.getElementById("contactEmail").value = currentUser.email;
  }

  let selectedRating = 5;

  ratingButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRating = parseInt(btn.dataset.rating, 10);
      ratingButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  messageInput.addEventListener("input", () => {
    charCount.textContent = messageInput.value.length;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    ["errContactName", "errContactEmail", "errContactMessage"].forEach((id) => {
      document.getElementById(id).textContent = "";
    });

    const name = document.getElementById("contactName").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const topic = document.getElementById("contactTopic").value;
    const message = messageInput.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    let valid = true;
    if (name.length < 2) {
      document.getElementById("errContactName").textContent = "Please enter your name.";
      valid = false;
    }
    if (!emailPattern.test(email)) {
      document.getElementById("errContactEmail").textContent = "Please enter a valid email.";
      valid = false;
    }
    if (message.length < 10) {
      document.getElementById("errContactMessage").textContent = "Please write at least 10 characters.";
      valid = false;
    }
    if (!valid) return;

    const submission = {
      name,
      email,
      topic,
      rating: selectedRating,
      message,
      date: new Date().toISOString().split("T")[0]
    };

    const feedbacks = JSON.parse(localStorage.getItem("kaarwan_feedbacks") || "[]");
    feedbacks.unshift(submission);
    localStorage.setItem("kaarwan_feedbacks", JSON.stringify(feedbacks));

    if (IS_HTTP_SERVER) {
      try {
        await fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(submission)
        });
      } catch {}
    }

    alertBox.className = "form-alert show success";
    alertBox.textContent = `Thank you, ${name}! Your ${topic.toLowerCase()} (${selectedRating}/5) has been saved to our database and sent to the Admin Panel.`;
    form.reset();
    if (currentUser) {
      document.getElementById("contactName").value = currentUser.name;
      document.getElementById("contactEmail").value = currentUser.email;
    }
    charCount.textContent = "0";
    loadLiveReviews();
  });

  async function loadLiveReviews() {
    if (!reviewsGrid) return;
    let items = JSON.parse(localStorage.getItem("kaarwan_feedbacks") || "[]");
    if (IS_HTTP_SERVER) {
      try {
        const res = await fetch("/api/messages");
        if (res.ok) items = await res.json();
      } catch {}
    }

    if (!items.length) {
      reviewsGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>No reviews yet. Be the first to share your thoughts!</p></div>`;
      return;
    }

    reviewsGrid.innerHTML = items
      .slice(0, 6)
      .map(
        (m) => `
        <article class="review-card">
          <div class="review-card-top">
            <strong style="color: var(--accent)">${escapeHtml(m.topic || "Review")} &middot; ${m.rating || 5} / 5</strong>
            <span>${escapeHtml(m.date || "")}</span>
          </div>
          <p style="color: var(--ink); margin-bottom: 0.75rem">&ldquo;${escapeHtml(m.message)}&rdquo;</p>
          <div class="note-author">${escapeHtml(m.name)}</div>
        </article>
      `
      )
      .join("");
  }

  loadLiveReviews();
});
