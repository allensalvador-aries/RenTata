const STORAGE_KEY = "maitemListingsV2";

const VISITOR_ID_KEY = "rentata_visitor_id";

function getOrCreateVisitorId() {
  let visitorId = localStorage.getItem(VISITOR_ID_KEY);

  if (!visitorId) {
    visitorId = crypto.randomUUID();
    localStorage.setItem(VISITOR_ID_KEY, visitorId);
  }

  return visitorId;
}


async function recordListingEvent(listingId, eventType) {
  if (!window.supabaseClient || !listingId) return;

  try {
    const visitorId = getOrCreateVisitorId();

    const { data, error } = await window.supabaseClient.rpc(
      "record_listing_event",
      {
        p_listing_id: String(listingId),
        p_event_type: eventType,
        p_visitor_id: visitorId,
      }
    );

    if (error) {
      console.error("Could not record listing event:", error);
      return;
    }

    console.log(
      data
        ? "Listing event recorded."
        : "Listing event skipped (within 60-second cooldown)."
    );
  } catch (error) {
    console.error("Analytics tracking failed:", error);
  }
}


const defaultListings = [
  {
    id: "maitem-garden",
    title: "Maitem Garden Rooms",
    owner: "Maitem Garden Rooms",
    price: 3500,
    room: "solo",
    building: "apartment",
    barangay: "Dahican",
    tier: "Creator's Choice",
    status: "Available",
    confirmed: "2026-10-05",
    address: "Near Dahican road",
    landmark: "Near school and local stores",
    gps: "",
    deposit: 3500,
    advance: 3500,
    amenities: [
      "Own CR",
      "Aircon",
      "Wifi included",
      "Water included",
      "Cooking allowed",
      "Parking (motor/car)",
      "CCTV/security",
    ],
    occupancy: ["Students only", "Working professionals"],
    curfew: "10:00 PM",
    contact: "Maitem Garden Rooms",
    phone: "09123456789",
    messenger: "https://m.me/",
    contactMethods: ["Call", "Text", "Messenger"],
    photos: [],
    endorsement:
      "I picked this place for its clean rooms, practical location, and comfortable setup for students.",
    reviews: [
      {
        reviewer: "J. Santos",
        role: "Student",
        stayed: "8 months",
        rating: 5,
        text: "Quiet, clean, and convenient for my daily commute.",
      },
      {
        reviewer: "M. Cruz",
        role: "Working professional",
        stayed: "5 months",
        rating: 4,
        text: "Good room setup and responsive contact person.",
      },
    ],
  },
  {
    id: "sunrise-boarding",
    title: "Sunrise Boarding House",
    owner: "Sunrise Boarding House",
    price: 1800,
    room: "roommate",
    building: "boarding-house",
    barangay: "Matiao",
    tier: "Featured",
    status: "Available",
    confirmed: "2026-10-04",
    address: "Matiao residential area",
    landmark: "Near market",
    gps: "",
    deposit: 1800,
    advance: 1800,
    amenities: [
      "Shared CR",
      "Electric fan only",
      "Water included",
      "Parking (motor/car)",
    ],
    occupancy: ["Students only"],
    curfew: "10:00 PM",
    contact: "Sunrise Boarding House",
    phone: "09987654321",
    messenger: "https://m.me/",
    contactMethods: ["Call", "Messenger"],
    photos: [],
    endorsement: "",
    reviews: [],
  },
  {
    id: "central-studio",
    title: "Central Studio Unit",
    owner: "Central Studio Unit",
    price: 5200,
    room: "whole",
    building: "apartment",
    barangay: "Central",
    tier: "Featured",
    status: "Available",
    confirmed: "2026-10-03",
    address: "Central area",
    landmark: "Near commercial area",
    gps: "",
    deposit: 5200,
    advance: 5200,
    amenities: ["Own CR", "Aircon", "Wifi included", "Cooking allowed"],
    occupancy: ["Working professionals"],
    curfew: "",
    contact: "Central Studio Unit",
    phone: "09111222333",
    messenger: "https://m.me/",
    contactMethods: ["Call", "Text"],
    photos: [],
    endorsement: "",
    reviews: [],
  },
  {
    id: "dahican-annex",
    title: "Dahican Annex Room",
    owner: "Dahican Annex",
    price: 2800,
    room: "solo",
    building: "house",
    barangay: "Dahican",
    tier: "Free",
    status: "Available",
    confirmed: "2026-10-02",
    address: "Dahican side street",
    landmark: "Near local stores",
    gps: "",
    deposit: 2800,
    advance: 2800,
    amenities: [
      "Own CR",
      "Electric fan only",
      "Water included",
      "Parking (motor/car)",
    ],
    occupancy: ["Mixed"],
    curfew: "",
    contact: "Dahican Annex",
    phone: "09000000001",
    messenger: "",
    contactMethods: ["Call", "Text"],
    photos: [],
    endorsement: "",
    reviews: [],
  },
  {
    id: "matiao-loft",
    title: "Matiao Loft Rooms",
    owner: "Matiao Loft",
    price: 4200,
    room: "solo",
    building: "apartment",
    barangay: "Matiao",
    tier: "Free",
    status: "Available",
    confirmed: "2026-10-01",
    address: "Matiao area",
    landmark: "Near school",
    gps: "",
    deposit: 4200,
    advance: 4200,
    amenities: ["Own CR", "Aircon", "Wifi included"],
    occupancy: ["Students only"],
    curfew: "10:00 PM",
    contact: "Matiao Loft",
    phone: "09000000002",
    messenger: "",
    contactMethods: ["Text"],
    photos: [],
    endorsement: "",
    reviews: [],
  },
  {
    id: "maitown-house",
    title: "Maitown House Rooms",
    owner: "Maitown House",
    price: 3000,
    room: "roommate",
    building: "house",
    barangay: "Mati",
    tier: "Free",
    status: "Limited vacancy",
    confirmed: "2026-09-30",
    address: "Mati residential area",
    landmark: "Near market",
    gps: "",
    deposit: 3000,
    advance: 3000,
    amenities: [
      "Shared CR",
      "Electric fan only",
      "Water included",
      "Cooking allowed",
    ],
    occupancy: ["Mixed"],
    curfew: "",
    contact: "Maitown House",
    phone: "09000000003",
    messenger: "",
    contactMethods: ["Call"],
    photos: [],
    endorsement: "",
    reviews: [],
  },
];

function cloneDefaults() {
  return JSON.parse(JSON.stringify(defaultListings));
}
function getListings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return cloneDefaults();
}
function saveListings(listings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(listings));
}
function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 55);
}
function peso(n) {
  return "₱" + Number(n || 0).toLocaleString("en-PH");
}
function esc(s) {
  return String(s ?? "").replace(
    /[&<>'"]/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        c
      ],
  );
}
function safeHttpsUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return "";
  }

  try {
    const url = new URL(value.trim());

    if (url.protocol !== "https:") {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}
function roomLabel(v) {
  return (
    { solo: "Solo", roommate: "With roommate/s", whole: "Whole unit" }[v] ||
    v ||
    "—"
  );
}
function buildingLabel(v) {
  return (
    {
      apartment: "Apartment",
      house: "House",
      "boarding-house": "Boarding house",
    }[v] ||
    v ||
    "—"
  );
}
function tierRank(v) {
  return { "Creator's Choice": 0, Featured: 1, Free: 2 }[v] ?? 3;
}
function tierClass(v) {
  return (
    {
      "Creator's Choice": "creator-choice",
      Featured: "featured",
      Free: "free",
    }[v] || ""
  );
}
function statusLabel(v) {
  return v || "Needs confirmation";
}
function isNewListing(l) {
  const publishedAt = l.publishedAt || l.published_at;

  if (!publishedAt) return false;

  const timestamp = Date.parse(publishedAt);
  if (!Number.isFinite(timestamp)) return false;

  const age = Date.now() - timestamp;
  const fourteenDays = 14 * 24 * 60 * 60 * 1000;

  return age >= 0 && age < fourteenDays;
}

function listingCard(l) {
  const photoUrl = l.photos?.[0];

  return `<article class="listing-card">
    <div class="listing-image">
      ${
        photoUrl
          ? `<img src="${esc(photoUrl)}" alt="${esc(l.title)}" class="listing-card-photo">`
          : `<span class="photo-label">Photo placeholder</span>`
      }

      <div class="listing-badges">
        ${isNewListing(l) ? '<span class="new-listing-badge">NEW</span>' : ""}

        <span class="tier-badge ${tierClass(l.tier)}">
          ${esc(l.tier)}
        </span>
      </div>
    </div>

    <div class="listing-body">
      <div class="listing-top">
        <h3>${esc(l.title)}</h3>
        <strong>${peso(l.price)}<small>/month</small></strong>
      </div>

      <p class="muted">${esc(roomLabel(l.room))} · ${esc(buildingLabel(l.building))} · ${esc(l.barangay)}</p>
      <p>${esc(l.landmark || l.address || "Local rental listing")}</p>

      <div class="tag-row">
        ${(l.amenities || [])
          .slice(0, 3)
          .map((a) => `<span>${esc(a)}</span>`)
          .join("")}
      </div>

      <a class="button ghost full" href="listing.html?id=${encodeURIComponent(l.id)}">View listing</a>
    </div>
  </article>`;
}

function sortListings(list) {
  return [...list].sort(
    (a, b) =>
      tierRank(a.tier) - tierRank(b.tier) || Number(a.price) - Number(b.price),
  );
}

async function initHome() {
  const grid = document.getElementById("listingGrid");
  if (!grid) return;

  const params = new URLSearchParams(location.search);
  const priceEl = document.getElementById("priceFilter");
  const roomEl = document.getElementById("roomFilter");
  const buildingEl = document.getElementById("buildingFilter");
  const barangayEl = document.getElementById("barangayFilter");
  const searchEl = document.getElementById("searchFilter");

  if (params.get("price")) priceEl.value = params.get("price");
  if (params.get("room")) roomEl.value = params.get("room");
  if (params.get("building")) buildingEl.value = params.get("building");
  if (params.get("barangay")) barangayEl.value = params.get("barangay");

  grid.innerHTML = '<p class="muted">Loading listings...</p>';

  // Load published listings from Supabase.

  // Load public listings using the restricted Supabase function.
  const { data, error } = await supabaseClient.rpc(
    "get_public_published_listings",
  );

  if (error) {
    console.error("Could not load public listings:", error);
    grid.innerHTML =
      "<p>Listings could not be loaded. Please refresh the page and try again.</p>";
    return;
  }

  // Convert Supabase field names to the names used by the existing UI.
  const listings = (data || []).map((row) => ({
    id: row.id,
    publishedAt: row.published_at || null,
    title: row.title || "Untitled listing",
    owner: row.owner_name || row.contact_name || "",
    price: Number(row.price || 0),
    deposit: Number(row.deposit || 0),
    advance: Number(row.advance || 0),
    room: row.room_type,
    building: row.building_type,
    barangay: row.barangay || "",
    address: row.address || "",
    landmark: row.landmark || "",
    tier: row.tier || "Free",
    status: row.availability_status || "Needs confirmation",
    confirmed: row.availability_confirmed_at || "",
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    occupancy: Array.isArray(row.occupancy_preferences)
      ? row.occupancy_preferences
      : [],
    curfew: row.curfew || "",
    contact: row.contact_name || "",
    phone: row.phone || "",
    messenger: row.messenger_url || "",
    contactMethods: Array.isArray(row.contact_methods)
      ? row.contact_methods
      : [],
    photos: (Array.isArray(row.photos) ? row.photos : [])
      .map((photo) => (typeof photo === "string" ? photo : photo?.url))
      .filter(Boolean),
    endorsement: row.endorsement || "",
    reviews: [],
  }));

  function render() {
    const max = priceEl.value === "all" ? Infinity : Number(priceEl.value);

    const filters = {
      room: roomEl.value,
      building: buildingEl.value,
      barangay: barangayEl.value,
    };

    const query = searchEl.value.trim().toLowerCase();

    const exact = listings.filter((l) => {
      const matchesSearch =
        !query ||
        [l.title, l.address, l.landmark, l.barangay].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query),
        );

      return (
        matchesSearch &&
        Number(l.price) <= max &&
        (filters.room === "all" || l.room === filters.room) &&
        (filters.building === "all" || l.building === filters.building) &&
        (filters.barangay === "all" || l.barangay === filters.barangay) &&
        l.status !== "Occupied"
      );
    });

    const sorted = sortListings(exact);

    grid.innerHTML = sorted.length ? sorted.map(listingCard).join("") : "";

    document.getElementById("resultCount").textContent =
      `${sorted.length} place${sorted.length === 1 ? "" : "s"}`;

    document.getElementById("filterSummary").textContent = exact.length
      ? `Showing ${sorted.length} exact match${sorted.length === 1 ? "" : "es"} · sorted by tier`
      : "No exact matches for your current filters";

    document
      .getElementById("emptyState")
      .classList.toggle("hidden", exact.length !== 0);

    const similar = sortListings(
      listings.filter((l) => !exact.includes(l) && l.status !== "Occupied"),
    ).slice(0, 3);

    document
      .getElementById("similarSection")
      .classList.toggle("hidden", exact.length !== 0 || similar.length === 0);

    document.getElementById("similarGrid").innerHTML = similar
      .map(listingCard)
      .join("");
  }

  document.getElementById("applyFilters").addEventListener("click", render);

  searchEl.addEventListener("input", render);

  document.getElementById("clearFilters").addEventListener("click", () => {
    priceEl.value = "all";
    roomEl.value = "all";
    buildingEl.value = "all";
    barangayEl.value = "all";
    searchEl.value = "";
    render();
  });

  document.getElementById("clearEmptyFilters").addEventListener("click", () => {
    priceEl.value = "all";
    roomEl.value = "all";
    buildingEl.value = "all";
    barangayEl.value = "all";
    searchEl.value = "";
    render();
  });

  document.getElementById("widenPrice").addEventListener("click", () => {
    priceEl.value = "3000";
    render();
  });

  render();
}

function initNoResults() {
  const grid = document.getElementById("similarPageGrid");
  if (!grid) return;
  grid.innerHTML = sortListings(getListings().filter((l) => l.price > 2000))
    .slice(0, 4)
    .map(listingCard)
    .join("");
}

async function initListing() {
  const root = document.getElementById("listingPage");
  if (!root) return;

  const id = new URLSearchParams(location.search).get("id");

  if (!id) {
    root.innerHTML = `
      <div class="container page-title">
        <h1>Listing not found</h1>
        <a class="button primary" href="index.html">Back to listings</a>
      </div>`;
    return;
  }

  root.innerHTML = `
    <div class="container page-title">
      <p class="muted">Loading listing details...</p>

    </div>`;

  // Fetch this specific published listing from Supabase.

  // Fetch one published listing through the restricted RPC.
  const { data, error } = await supabaseClient.rpc(
    "get_public_published_listings",
    {
      p_listing_id: String(id),
    },
  );

  const row = data?.[0] ?? null;
  console.log("PUBLIC SUPABASE ROW:", row);
  console.log("PUBLIC AMENITIES:", row?.amenities);
  console.log("PUBLIC OCCUPANCY:", row?.occupancy_preferences);

  if (error) {
    console.error("Error loading listing:", error);
    root.innerHTML = `
      <div class="container page-title">
        <h1>Unable to load listing</h1>
        <p>Please refresh the page and try again.</p>
        <a class="button primary" href="index.html">Back to listings</a>
      </div>`;
    return;
  }

  if (!row) {
    root.innerHTML = `
      <div class="container page-title">
        <h1>Listing not found</h1>
        <p>This listing may have been unpublished or removed.</p>
        <a class="button primary" href="index.html">Browse listings</a>
      </div>`;
    return;
  }

  // Match the field names used by the existing detail-page layout.
  const l = {
    id: row.id,
    title: row.title || "Untitled listing",
    owner: row.owner_name || "",
    price: Number(row.price || 0),
    deposit: Number(row.deposit || 0),
    advance: Number(row.advance || 0),
    room: row.room_type || "",
    building: row.building_type || "",
    barangay: row.barangay || "",
    address: row.address || "",
    landmark: row.landmark || "",
    tier: row.tier || "Free",
    status: row.availability_status || "Needs confirmation",
    confirmed: row.availability_confirmed_at || "",
    amenities: Array.isArray(row.amenities)
      ? row.amenities
      : (typeof row.amenities === "string"
          ? row.amenities.split(",").map(a => a.trim()).filter(Boolean)
          : []),

    occupancy: Array.isArray(row.occupancy_preferences)
      ? row.occupancy_preferences
      : (typeof row.occupancy_preferences === "string"
          ? row.occupancy_preferences.split(",").map(o => o.trim()).filter(Boolean)
          : []),
    curfew: row.curfew || "",
    contact: row.contact_name || "",
    phone: row.phone || "",
    messenger: row.messenger_url || "",
    contactMethods: Array.isArray(row.contact_methods)
      ? row.contact_methods
      : [],
    photos: (Array.isArray(row.photos) ? row.photos : [])
      .map((photo) => (typeof photo === "string" ? photo : photo?.url))
      .filter(Boolean),
    reviews: [],
  };
  // Record a listing view with a six-hour visitor cooldown.
  try {
    const visitorId = getOrCreateVisitorId();

    const { data: viewRecorded, error: analyticsError } =
      await supabaseClient.rpc("record_listing_view", {
        p_listing_id: l.id,
        p_visitor_id: visitorId,
      });

    if (analyticsError) {
      console.warn("Could not record listing view:", analyticsError);
    } else {
      console.log(
        viewRecorded
          ? "Listing view recorded."
          : "Listing view skipped (within six-hour cooldown).",
      );
    }
  } catch (error) {
    console.warn("Listing view tracking failed:", error);
  }

  const reviews = l.reviews;
  const avg = "—";
  const photos = l.photos;

  const safePhotos = photos.map((photo) => safeHttpsUrl(photo)).filter(Boolean);

  const safeMessenger = safeHttpsUrl(l.messenger);
  const safePhone = String(l.phone ?? "").replace(/[^\d+]/g, "");

  document.title = `RenTata — ${l.title}`;

  root.innerHTML = `
    <section class="container detail-page">
      <div class="detail-main">
        <a class="back-link" href="index.html">← Back to listings</a>


        <div class="gallery">
          <div class="gallery-main">
            ${
              safePhotos[0]
                ? `<img src="${esc(safePhotos[0])}"
                  alt="${esc(l.title)}"
                  class="gallery-clickable"
                  data-photo-index="0">`
                : "<span>Photo gallery placeholder</span>"
            }
            ${
              photos.length > 1
                ? `
              <button class="gallery-arrow gallery-prev"
                      type="button" aria-label="Previous photo">‹</button>
              <button class="gallery-arrow gallery-next"
                      type="button" aria-label="Next photo">›</button>
            `
                : ""
            }
          </div>

          <div class="gallery-strip">
            ${safePhotos
              .slice(0, 4)
              .map(
                (p, i) =>
                  `<img src="${esc(p)}"
                    alt="${esc(l.title)}"
                    class="gallery-clickable"
                    data-photo-index="${i}">`,
              )
              .join("")}
          </div>
        </div>

        <div id="photoLightbox" class="photo-lightbox" hidden>
          <button type="button" class="lightbox-close"
                  aria-label="Close photo viewer">×</button>
          <button type="button" class="lightbox-arrow lightbox-prev"
                  aria-label="Previous photo">‹</button>
          <img id="lightboxImage" src="" alt="">
          <button type="button" class="lightbox-arrow lightbox-next"
                  aria-label="Next photo">›</button>
          <div id="lightboxCounter" class="lightbox-counter"></div>
        </div>


        <div class="detail-heading">
          <div>
            <span class="tier-badge">${esc(l.tier)}</span>
            <h1>${esc(l.title)}</h1>
            <p class="muted">${esc(l.address)} · ${esc(l.barangay)}</p>
          </div>
        </div>

        ${
          l.tier === "Creator's Choice" && l.endorsement
            ? `<div class="endorsement">
               <strong>Why I picked this place</strong>
               <p>${esc(l.endorsement)}</p>
             </div>`
            : ""
        }

        <section class="detail-section">
          <h2>Room & pricing</h2>
          <div class="info-grid">
            <div><span>Room type</span><strong>${esc(roomLabel(l.room))}</strong></div>
            <div><span>Building</span><strong>${esc(buildingLabel(l.building))}</strong></div>
            <div><span>Price / month</span><strong>${peso(l.price)}</strong></div>
            <div><span>Deposit / advance</span><strong>${peso(l.deposit)} / ${peso(l.advance)}</strong></div>
          </div>
        </section>

        <section class="detail-section">
          <h2>Amenities</h2>
          <div class="check-list">
            ${
              (Array.isArray(l.amenities)
                ? l.amenities
                : (l.amenities || "").split(",")
              )
                .map((a) => a.trim())
                .filter(Boolean)
                .map((a) => `<span>✓ ${esc(a)}</span>`)
                .join("")
            }
          </div>
        </section>

        <section class="detail-section">
          <h2>House rules</h2>
          <div class="info-grid">
            <div><span>Occupancy</span><strong>${esc(l.occupancy.join(", ") || "Not specified")}</strong></div>
            <div><span>Curfew</span><strong>${esc(l.curfew || "None specified")}</strong></div>
          </div>
        </section>

        <section class="detail-section">
          <h2>Reviews</h2>
          <div class="review-summary">
            <strong>${avg}</strong>
            <span>No reviews yet</span>
          </div>
          <div class="reviews">
            <p class="muted">No reviews yet.</p>
          </div>
        </section>


        <section class="detail-section">
          <h2>Location</h2>
          <p>${esc(l.address || "Address not specified")} · ${esc(l.barangay)}</p>
          <p class="muted">${esc(l.landmark)}</p>
          <div id="listingMap" class="listing-map"></div>
        </section>
      </div>

      <aside class="contact-card">
        <span class="eyebrow">${esc(statusLabel(l.status))}</span>
        <h2>${peso(l.price)}<small>/month</small></h2>
        <p>${esc(roomLabel(l.room))} · ${esc(l.barangay)}</p>
        <div class="contact-actions">
          ${
            safeMessenger
              ? `<a class="button primary"
                  href="${esc(safeMessenger)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  id="listingMessengerButton">Messenger</a>`
              : ""
          }
          ${
            safePhone
              ? `<a class="button ghost"
                href="tel:${esc(safePhone)}"
                id="listingCallButton">Call</a>`
              : ""
          }
        </div>
        <small>Last confirmed: ${esc(
          l.confirmed
            ? new Date(l.confirmed).toLocaleDateString("en-PH", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })
            : "Not yet confirmed"
        )}</small>
      </aside>
    </section>`;

  const mapElement = document.getElementById("listingMap");

  if (mapElement && window.L) {
    try {
      const { data: locationData, error: locationError } =
        await supabaseClient.rpc("get_public_listing_location", {
          p_listing_id: String(l.id),
        });

      if (locationError) throw locationError;

      const location = locationData?.[0];

      if (location) {
        const latitude = Number(location.latitude);
        const longitude = Number(location.longitude);

        const map = L.map(mapElement).setView([latitude, longitude], 16);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        }).addTo(map);

        L.marker([latitude, longitude])
          .addTo(map)
          .bindPopup(`<strong>${esc(l.title)}</strong>`)
          .openPopup();

        const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

        const directionsLink = document.createElement("a");
        directionsLink.href = directionsUrl;
        directionsLink.target = "_blank";
        directionsLink.rel = "noopener noreferrer";
        directionsLink.className = "button ghost";
        directionsLink.textContent = "Get directions";

        mapElement.insertAdjacentElement("afterend", directionsLink);
      } else {
        mapElement.textContent =
          "Exact location is not available for this listing.";
      }
    } catch (error) {
      console.error("Unable to load listing map:", error);
      mapElement.textContent = "Unable to load the property map.";
    }
  } else if (mapElement) {
    mapElement.textContent = "The map library could not be loaded.";
  }

  const lightbox = document.getElementById("photoLightbox");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxCounter = document.getElementById("lightboxCounter");

  let currentPhotoIndex = 0;

  function showPhoto(index) {
  if (!safePhotos.length) return;

  currentPhotoIndex =
    (index + safePhotos.length) % safePhotos.length;

  lightboxImage.src = safePhotos[currentPhotoIndex];
  lightboxImage.alt = `${l.title} — Photo ${currentPhotoIndex + 1}`;
  lightboxCounter.textContent =
    `${currentPhotoIndex + 1} / ${safePhotos.length}`;

  lightbox.hidden = false;
  document.body.classList.add("lightbox-open");
}

  function closePhotoViewer() {
    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
  }

  root.querySelectorAll(".gallery-clickable").forEach((img) => {
    img.addEventListener("click", () => {
      showPhoto(Number(img.dataset.photoIndex));
    });
  });

  root.querySelector(".gallery-prev")?.addEventListener("click", () => {
    showPhoto(currentPhotoIndex - 1);
  });

  root.querySelector(".gallery-next")?.addEventListener("click", () => {
    showPhoto(currentPhotoIndex + 1);
  });

  lightbox.querySelector(".lightbox-prev").addEventListener("click", () => {
    showPhoto(currentPhotoIndex - 1);
  });

  lightbox.querySelector(".lightbox-next").addEventListener("click", () => {
    showPhoto(currentPhotoIndex + 1);
  });

  lightbox
    .querySelector(".lightbox-close")
    .addEventListener("click", closePhotoViewer);

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closePhotoViewer();
  });

  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;

    if (event.key === "Escape") closePhotoViewer();
    if (event.key === "ArrowLeft") showPhoto(currentPhotoIndex - 1);
    if (event.key === "ArrowRight") showPhoto(currentPhotoIndex + 1);
  });


// Track contact-button clicks.
document
  .getElementById("listingMessengerButton")
  ?.addEventListener("click", () => {
    recordListingEvent(l.id, "messenger_click");
  });

document
  .getElementById("listingCallButton")
  ?.addEventListener("click", () => {
    recordListingEvent(l.id, "call_click");
  });
}

function checkboxValues(name) {
  return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(
    (x) => x.value,
  );
}
function setChecks(name, values) {
  document
    .querySelectorAll(`input[name="${name}"]`)
    .forEach((x) => (x.checked = (values || []).includes(x.value)));
}
function formatDateInput(date) {
  return date.toISOString().slice(0, 10);
}

async function initAdmin() {
  const rows = document.getElementById("adminRows");
  if (!rows) return;

  if (!window.supabaseClient) {
    rows.innerHTML =
      '<tr><td colspan="5">Supabase is not initialized.</td></tr>';
    return;
  }

  const db = window.supabaseClient;
  let listings = [];

  const form = document.getElementById("editForm");
  const deleteBtn = document.getElementById("deleteListingBtn");
  const formTitle = document.getElementById("formTitle");

  function mapDatabaseListing(row) {
    return {
      ...row,
      id: String(row.id),
      title: row.title || "",
      owner: row.owner_name || row.contact_name || "",
      price: Number(row.price || 0),
      deposit: Number(row.deposit || 0),
      advance: Number(row.advance || 0),
      room: row.room_type || "solo",
      building: row.building_type || "apartment",
      barangay: row.barangay || "",
      address: row.address || "",
      landmark: row.landmark || "",
      gps: "",
      tier: row.tier || "Free",
      status: row.availability_status || "Needs confirmation",
      confirmed: row.availability_confirmed_at
        ? String(row.availability_confirmed_at).slice(0, 10)
        : "",
      amenities: Array.isArray(row.amenities) ? row.amenities : [],
      occupancy: Array.isArray(row.occupancy_preferences)
        ? row.occupancy_preferences
        : [],
      curfew: row.curfew || "",
      contact: row.contact_name || "",
      phone: row.phone || "",
      messenger: row.messenger_url || "",
      contactMethods: Array.isArray(row.contact_methods)
        ? row.contact_methods
        : [],
      photos: (Array.isArray(row.photos) ? row.photos : [])
        .map((photo) => {
          if (typeof photo === "string") {
            return { url: photo, path: null };
          }

          if (!photo || typeof photo.url !== "string") {
            return null;
          }

          return {
            url: photo.url,
            path: typeof photo.path === "string" ? photo.path : null,
          };
        })
        .filter(Boolean),
      endorsement: row.endorsement || "",
      reviews: [],
    };
  }

  async function loadListings() {
    rows.innerHTML =
      '<tr><td colspan="5">Loading listings from Supabase...</td></tr>';

    const { data, error } = await db
      .from("listings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Could not load admin listings:", error);
      rows.innerHTML = `
        <tr>
          <td colspan="5">
            Could not load listings from Supabase.
            Check your connection and admin permissions, then refresh.
          </td>
        </tr>`;
      throw error;
    }

    listings = (data || []).map(mapDatabaseListing);
    renderRows();
  }

  function renderRows() {
    rows.innerHTML = listings
      .map(
        (l) => `
      <tr>
        <td>
          <strong>${esc(l.title)}</strong>
          <small>
            ${esc(l.barangay)} · ${esc(roomLabel(l.room))}
          </small>
          <small>
            Publication:
            ${esc(l.publication_status || "Unknown")}
          </small>
        </td>
        <td>
          <span class="tier-mini ${tierClass(l.tier)}">
            ${esc(l.tier)}
          </span>
        </td>
        <td>${esc(l.status)}</td>
        <td>${esc(l.confirmed || "—")}</td>
        <td class="row-actions">

        <button class="table-button"
                type="button"
                data-edit="${esc(l.id)}">
          Edit
        </button>

        ${
          l.publication_status === "deleted"
            ? `<button class="table-button"
                    type="button"
                    data-restore="${esc(l.id)}">
              Restore
            </button>`
            : `<button class="table-button danger"
                    type="button"
                    data-delete="${esc(l.id)}">
              Move to Trash
            </button>`
        }

        </td>
      </tr>
    `,
      )
      .join("");

    if (listings.length === 0) {
      rows.innerHTML = `
        <tr>
          <td colspan="5">No listings have been saved in Supabase yet.</td>
        </tr>`;
    }
  }

  function resetForm() {
    form.reset();

    document.getElementById("editId").value = "";

    document.getElementById("editTier").value = "Free";
    document.getElementById("editStatus").value = "Available";

    setChecks("amenities", []);
    setChecks("occupancy", []);
    setChecks("contactMethods", []);

    formTitle.textContent = "Add new listing";
    deleteBtn.classList.add("hidden");
    document.getElementById("saveButton").textContent = "Add listing";

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

    function renderAdminPhotos(photos) {
  const container = document.getElementById("adminPhotoList");
  if (!container) return;

  container.innerHTML = "";

  if (!Array.isArray(photos) || photos.length === 0) {
    container.textContent = "No photos uploaded.";
    return;
  }

  photos.forEach((photo, index) => {
    const item = document.createElement("div");
    item.className = "admin-photo-item";

    const image = document.createElement("img");
    image.src = photo.url;
    image.alt = `Listing photo ${index + 1}`;
    image.loading = "lazy";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => {
      removeAdminPhoto(index);
    });

    item.append(image, removeButton);
    container.appendChild(item);
  });
}

  function loadForm(id) {
    const l = listings.find((x) => x.id === id);
    if (!l) return;

    document.getElementById("editId").value = l.id;
    document.getElementById("editTitle").value = l.title;
    document.getElementById("editOwner").value = l.owner;
    document.getElementById("editAddress").value = l.address;
    document.getElementById("editLandmark").value = l.landmark;
    document.getElementById("editBarangay").value = l.barangay;

    // GPS coordinates are stored separately for location privacy.
    document.getElementById("editGps").value = "";

    document.getElementById("editRoom").value = l.room;
    document.getElementById("editPrice").value = l.price;
    document.getElementById("editDeposit").value = l.deposit;
    document.getElementById("editAdvance").value = l.advance;
    document.getElementById("editBuilding").value = l.building;
    document.getElementById("editTier").value = l.tier;
    document.getElementById("editStatus").value = l.status;
    document.getElementById("editConfirmed").value = l.confirmed;

    document.getElementById("editCurfew").value = l.curfew;
    document.getElementById("editContact").value = l.contact;
    document.getElementById("editPhone").value = l.phone;
    document.getElementById("editMessenger").value = l.messenger;
    document.getElementById("editPhotos").value = l.photos.join("\n");
    document.getElementById("editEndorsement").value = l.endorsement;

    setChecks("amenities", l.amenities);
    setChecks("occupancy", l.occupancy);
    setChecks("contactMethods", l.contactMethods);

    formTitle.textContent = "Edit listing";
    deleteBtn.classList.remove("hidden");
    document.getElementById("saveButton").textContent = "Save changes";

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeListing(id) {
    const listing = listings.find((l) => l.id === id);
    if (!listing) return;

    if (
      !confirm(
        `Move "${listing.title}" to Trash? It will disappear from the public website and can be restored later.`,
      )
    ) {
      return;
    }

    const { data, error } = await db
      .from("listings")
      .update({
        publication_status_before_delete:
          listing.publication_status || "published",
        publication_status: "deleted",
        deleted_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Could not move listing to Trash:", error);
      alert(`Could not move listing to Trash: ${error.message}`);
      return;
    }

    if (!data) {
      alert(
        "No listing was updated. Check your admin permissions and RLS policies.",
      );
      return;
    }

    if (document.getElementById("editId").value === id) {
      resetForm();
    }

    try {
      await loadListings();
      alert("Listing moved to Trash. You can restore it later.");
    } catch (error) {
      alert(
        "The listing was moved to Trash, but the table could not refresh. Please refresh the page.",
      );
    }
  }

  async function restoreListing(id) {
    const listing = listings.find((l) => l.id === id);

    if (!listing || listing.publication_status !== "deleted") {
      return;
    }

    if (!confirm(`Restore "${listing.title}"?`)) {
      return;
    }

    const restoreStatus =
      listing.publication_status_before_delete || "published";

    const { data, error } = await db
      .from("listings")
      .update({
        publication_status: restoreStatus,
        publication_status_before_delete: null,
        deleted_at: null,
      })
      .eq("id", id)
      .eq("publication_status", "deleted")
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Could not restore listing:", error);
      alert(`Could not restore listing: ${error.message}`);
      return;
    }

    if (!data) {
      alert(
        "The listing was not restored. Refresh and check its current status.",
      );
      return;
    }

    try {
      await loadListings();
      alert(
        restoreStatus === "published"
          ? "Listing restored and published."
          : `Listing restored with status "${restoreStatus}".`,
      );
    } catch (error) {
      alert(
        "The listing was restored, but the table could not refresh. Please refresh the page.",
      );
    }
  }
  rows.addEventListener("click", async (event) => {
    const edit = event.target.closest("[data-edit]");
    const del = event.target.closest("[data-delete]");
    const restore = event.target.closest("[data-restore]");

    if (edit) loadForm(edit.dataset.edit);
    if (del) await removeListing(del.dataset.delete);
    if (restore) await restoreListing(restore.dataset.restore);
  });

  document.getElementById("newListingBtn").addEventListener("click", resetForm);

  document.getElementById("resetForm").addEventListener("click", resetForm);

  deleteBtn.addEventListener("click", async () => {
    const id = document.getElementById("editId").value;
    if (id) await removeListing(id);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const editId = document.getElementById("editId").value;
    const id =
      editId ||
      `${slugify(document.getElementById("editTitle").value)}-${Date.now()}`;

    const old = listings.find((l) => l.id === editId);

    const item = {
      id,
      title: document.getElementById("editTitle").value.trim(),
      owner: document.getElementById("editOwner").value.trim(),
      address: document.getElementById("editAddress").value.trim(),
      landmark: document.getElementById("editLandmark").value.trim(),
      barangay: document.getElementById("editBarangay").value.trim(),
      room: document.getElementById("editRoom").value,
      price: Number(document.getElementById("editPrice").value),
      deposit: Number(document.getElementById("editDeposit").value || 0),
      advance: Number(document.getElementById("editAdvance").value || 0),
      building: document.getElementById("editBuilding").value,
      tier: document.getElementById("editTier").value,
      status: document.getElementById("editStatus").value,
      confirmed: document.getElementById("editConfirmed").value,
      amenities: checkboxValues("amenities"),
      occupancy: checkboxValues("occupancy"),
      curfew: document.getElementById("editCurfew").value.trim(),
      contact: document.getElementById("editContact").value.trim(),
      phone: document.getElementById("editPhone").value.trim(),
      messenger: document.getElementById("editMessenger").value.trim(),
      contactMethods: checkboxValues("contactMethods"),
      photos: document
        .getElementById("editPhotos")
        .value.split("\n")
        .map((value) => value.trim())
        .filter(Boolean),
      endorsement: document.getElementById("editEndorsement").value.trim(),
    };

    if (!item.title || !item.barangay || !item.price) {
      alert("Please fill in the listing name, barangay, and price.");
      return;
    }

    const payload = {
      title: item.title,
      owner_name: item.owner || item.contact || item.title,
      address: item.address,
      landmark: item.landmark,
      barangay: item.barangay,
      room_type: item.room,
      building_type: item.building,
      price: item.price,
      deposit: item.deposit,
      advance: item.advance,
      tier: item.tier,
      availability_status: item.status,
      availability_confirmed_at: item.confirmed
        ? `${item.confirmed}T12:00:00+08:00`
        : null,
      amenities: item.amenities,
      occupancy_preferences: item.occupancy,
      curfew: item.curfew,
      contact_name: item.contact,
      phone: item.phone,
      messenger_url: item.messenger,
      contact_methods: item.contactMethods,
      photos: item.photos,
      endorsement: item.endorsement,

      // Preserve the current publication state when editing.
      // New listings created through this admin form are published.
      publication_status: old
        ? (old.publication_status ?? "published")
        : "published",
    };

    try {
      if (old) {
        const { data, error } = await db
          .from("listings")
          .update(payload)
          .eq("id", id)
          .select("id")
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          throw new Error(
            "No record was updated. Check your admin permissions and RLS policies.",
          );
        }
      } else {
        const { error } = await db.from("listings").insert({
          id,
          owner_id: null,
          ...payload,
        });

        if (error) throw error;
      }

      await loadListings();
      resetForm();

      alert(
        old
          ? "Listing updated in Supabase."
          : "New listing saved to Supabase and published.",
      );
    } catch (error) {
      console.error("Could not save listing:", error);
      alert(`Could not save the listing: ${error.message}`);
    }
  });

  // Load real database records when opening admin.html.
  resetForm();

  try {
    await loadListings();
  } catch (error) {
    console.error("Initial listing load failed:", error);
  }
}

async function updateAdminLinkVisibility() {
  const adminLink = document.querySelector(
    'a[href="admin.html"]'
  );

  if (!adminLink) return;

  // Hide the link by default.
  adminLink.style.display = "none";

  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) return;

    const user = sessionData.session.user;

    const { data: profile, error: profileError } =
      await supabaseClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

    if (profileError || !profile) return;

    if (profile.role === "admin") {
      adminLink.style.display = "";
    }

  } catch (error) {
    console.error("Admin link verification failed:", error);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateAdminLinkVisibility();

  initHome();
  initNoResults();
  initListing();
  initAdmin();
});
