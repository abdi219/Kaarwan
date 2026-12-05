/* Packages Page — Filtering, Search, Sorting & Comparison Table */

document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("allPackagesGrid");
  const tableBody = document.getElementById("comparisonTableBody");
  const filterButtons = document.querySelectorAll("#regionFilters .filter-btn");
  const searchInput = document.getElementById("packageSearch");
  const sortSelect = document.getElementById("packageSort");

  if (!grid || !tableBody) return;

  // Check URL parameters (e.g., coming from Hero search bar)
  const params = new URLSearchParams(window.location.search);
  let activeRegion = params.get("region") || "all";
  let activeCategory = params.get("category") || "all";

  filterButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.region === activeRegion);
    btn.addEventListener("click", () => {
      activeRegion = btn.dataset.region;
      activeCategory = "all";
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderPackages();
    });
  });

  searchInput.addEventListener("input", renderPackages);
  sortSelect.addEventListener("change", renderPackages);

  function renderPackages() {
    const query = searchInput.value.trim().toLowerCase();

    let filtered = TOUR_PACKAGES.filter((pkg) => {
      const matchRegion = activeRegion === "all" || pkg.region === activeRegion;
      const matchCategory = activeCategory === "all" || pkg.category === activeCategory;
      const matchSearch =
        !query ||
        pkg.title.toLowerCase().includes(query) ||
        pkg.region.toLowerCase().includes(query) ||
        pkg.summary.toLowerCase().includes(query);

      return matchRegion && matchCategory && matchSearch;
    });

    // Apply sort option
    const sortBy = sortSelect.value;
    if (sortBy === "price-asc") filtered.sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") filtered.sort((a, b) => b.price - a.price);
    if (sortBy === "duration-asc") filtered.sort((a, b) => a.days - b.days);

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1">
          <h3>No matching packages found</h3>
          <p style="margin-top: 0.5rem">Try selecting a different region or clearing your search.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map((pkg, idx) => createPackageCardHTML(pkg, idx)).join("");
    if (typeof initScrollReveal === "function") initScrollReveal();
  }

  function renderComparisonTable() {
    tableBody.innerHTML = TOUR_PACKAGES.map(
      (pkg) => `
        <tr>
          <td><strong>${pkg.title}</strong></td>
          <td>${pkg.region}</td>
          <td>${pkg.duration}</td>
          <td>${pkg.stay}</td>
          <td>${pkg.meals}</td>
          <td><strong>$${pkg.price.toLocaleString()}</strong></td>
          <td>
            <a href="booking.html?package=${pkg.id}" class="text-link">Book &rarr;</a>
          </td>
        </tr>
      `
    ).join("");
  }

  renderPackages();
  renderComparisonTable();
});
