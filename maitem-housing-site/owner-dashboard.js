const listingForm = document.getElementById("listingForm");
const listingList = document.getElementById("listingList");
const pageMessage = document.getElementById("pageMessage");
const ownerWelcome = document.getElementById("ownerWelcome");
const formHeading = document.getElementById("formHeading");

let currentUser = null;
let currentProfile = null;
let editingListingId = null;
let saving = false;
let existingPhotos = [];

function showPageMessage(message, type = "") {
  if (!pageMessage) {
    console.warn("Message element #pageMessage was not found:", message);
    return;
  }

  pageMessage.textContent = message;
  pageMessage.className = "owner-message";

  if (type) {
    pageMessage.classList.add(type);
  }

  // Make the message visible and accessible.
  pageMessage.style.display = message ? "block" : "none";
  pageMessage.setAttribute("role", type === "error" ? "alert" : "status");
  pageMessage.setAttribute("aria-live", "polite");
}

function showListingMessage(message, type = "") {
  const listingMessage = document.getElementById("listingMessage");

  if (!listingMessage) {
    console.warn("Message element #listingMessage was not found:", message);
    return;
  }

  listingMessage.textContent = message;
  listingMessage.className = "owner-message";

  if (type) {
    listingMessage.classList.add(type);
  }

  listingMessage.style.display = message ? "block" : "none";
  listingMessage.setAttribute("role", type === "error" ? "alert" : "status");
  listingMessage.setAttribute("aria-live", "polite");
}

function getValue(id) {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`Missing form element with id="${id}". Check owner.html.`);
  }

  return element.value.trim();
}

function setValue(id, value) {
  document.getElementById(id).value = value ?? "";
}

function optionalNumber(id) {
  const value = getValue(id);
  return value === "" ? null : Number(value);
}

function splitLines(value) {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitCommaList(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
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


function normalizePhotos(photos) {
  return (Array.isArray(photos) ? photos : [])
    .map((photo) => {
      const rawUrl =
        typeof photo === "string"
          ? photo
          : photo && typeof photo.url === "string"
            ? photo.url
            : "";

      const url = safeHttpsUrl(rawUrl);

      if (!url) return null;

      return {
        url,
        path:
          photo && typeof photo === "object" &&
          typeof photo.path === "string"
            ? photo.path
            : null,
      };
    })
    .filter(Boolean);
}


function renderExistingPhotos() {
    const container = document.getElementById("existingPhotoList");
    if (!container) return;

    container.innerHTML = existingPhotos.map((photo, index) => {
        const safeUrl = safeHttpsUrl(photo.url);

        return `
            <div class="owner-photo-item">
                ${
                    safeUrl
                        ? `<img
                            src="${escapeHTML(safeUrl)}"
                            alt="Saved property photo ${index + 1}"
                        >`
                        : `<span>Photo unavailable</span>`
                }

                <span>${index === 0 ? "Main photo" : `Photo ${index + 1}`}</span>

                <button
                    type="button"
                    class="remove-photo-button"
                    data-remove-photo="${index}"
                >
                    Remove
                </button>
            </div>
        `;
    }).join("");


  container.querySelectorAll("[data-remove-photo]").forEach(button => {
      button.addEventListener("click", async () => {
          const index = Number(button.dataset.removePhoto);

          button.disabled = true;
          button.textContent = "Removing...";

          try {
              await removeExistingPhoto(index);
          } catch (error) {
              console.error("Photo removal handler failed:", error);
              showPageMessage(
                  "Unable to remove photo. Please try again.",
                  "error"
              );
          } finally {
              button.disabled = false;
              button.textContent = "Remove";
          }
      });
  });
}


async function removeExistingPhoto(index) {
    if (!editingListingId || !currentUser) return;

    if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= existingPhotos.length
    ) {
        return;
    }

    const photo = existingPhotos[index];
    if (!photo) return;

    if (!confirm("Remove this photo from your listing?")) {
        return;
    }

    try {
        // Validate the storage path BEFORE changing the database.
        if (photo.path) {
            const expectedPrefix =
                `${currentUser.id}/${editingListingId}/`;

            if (!photo.path.startsWith(expectedPrefix)) {
                throw new Error("Invalid photo storage path.");
            }
        }

        const updatedPhotos = existingPhotos.filter(
            (_, photoIndex) => photoIndex !== index
        );

        // Remove the photo reference from the database.
        const { data: updatedListing, error: updateError } = await supabaseClient
            .from("listings")
            .update({
                photos: updatedPhotos,
                updated_at: new Date().toISOString()
            })
            .eq("id", editingListingId)
            .eq("owner_id", currentUser.id)
            .select("id")
            .maybeSingle();

        if (updateError) throw updateError;

        if (!updatedListing) {
            throw new Error(
                "Listing could not be updated. Please refresh and try again."
            );
        }

        // Update the local photo list.
        existingPhotos = updatedPhotos;
        renderExistingPhotos();

        // Delete the actual file from Supabase Storage.
        if (photo.path) {
            const { error: deleteError } = await supabaseClient.storage
                .from("listing-photos")
                .remove([photo.path]);

            if (deleteError) {
                console.error(
                    "Storage deletion failed:",
                    deleteError
                );

                showPageMessage(
                    "Photo removed from listing, but storage cleanup failed.",
                    "error"
                );

                return;
            }
        }

        showPageMessage("Photo removed successfully.", "success");

    } catch (error) {
        console.error("Photo removal failed:", error);

        showPageMessage(
            "The photo could not be removed. Please try again.",
            "error"
        );
    }
}

async function uploadSelectedPhotos(listingId) {
    const input = document.getElementById("photoFiles");
    const files = Array.from(input.files || []);

    if (files.length === 0) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxSize = 5 * 1024 * 1024;

    // Validate every file before uploading.
    for (const file of files) {
        if (!allowedTypes.includes(file.type)) {
            throw new Error(
                `${file.name} is not supported. Use JPG, PNG, or WebP.`
            );
        }

        if (file.size > maxSize) {
            throw new Error(`${file.name} exceeds the 5 MB limit.`);
        }
    }

  const uploadedPhotos = [];
let databaseUpdated = false;

    try {
        for (const file of files) {
            const extension = {
                "image/jpeg": "jpg",
                "image/png": "png",
                "image/webp": "webp",
            }[file.type];

            const path =
                `${currentUser.id}/${listingId}/${crypto.randomUUID()}.${extension}`;

            const { error: uploadError } = await supabaseClient.storage
                .from("listing-photos")
                .upload(path, file, {
                    contentType: file.type,
                    upsert: false,
                });

            if (uploadError) throw uploadError;

            const { data } = supabaseClient.storage
                .from("listing-photos")
                .getPublicUrl(path);

            uploadedPhotos.push({
                url: data.publicUrl,
                path,
            });
        }

        const updatedPhotos = [...existingPhotos, ...uploadedPhotos];
        const { data: updatedListing, error: updateError } = await supabaseClient
            .from("listings")
            .update({
                photos: updatedPhotos,
                updated_at: new Date().toISOString(),
            })
            .eq("id", listingId)
            .eq("owner_id", currentUser.id)
            .select("id")
            .maybeSingle();

        if (updateError) throw updateError;

        if (!updatedListing) {
            throw new Error(
                "Listing could not be updated with the new photos. Please refresh and try again."
            );
        }
        databaseUpdated = true;

        existingPhotos = updatedPhotos;
        input.value = "";
        renderExistingPhotos();

    } catch (error) {
    // Only clean up files if the database update did not succeed.
    if (!databaseUpdated) {
        const uploadedPaths = uploadedPhotos.map(photo => photo.path);

        if (uploadedPaths.length > 0) {
            const { error: cleanupError } = await supabaseClient.storage
                .from("listing-photos")
                .remove(uploadedPaths);

            if (cleanupError) {
                console.error(
                    "Uploaded photo cleanup failed:",
                    cleanupError
                );
            }
        }
    }

    throw error;
}
}


function resetListingForm() {
  listingForm.reset();
  existingPhotos = [];
  document.getElementById("photoFiles").value = "";
  renderExistingPhotos();
  editingListingId = null;
  formHeading.textContent = "Create a listing";

  document.getElementById("saveDraftButton").textContent = "Save draft";
  document.getElementById("publishButton").textContent = "Publish listing";
}

async function fillListingForm(listing) {

  editingListingId = listing.id;
  formHeading.textContent = "Edit listing";

  setValue("title", listing.title);
  setValue("contactName", listing.contact_name);
  setValue("price", listing.price);
  setValue("deposit", listing.deposit);
  setValue("advance", listing.advance);
  setValue("roomType", listing.room_type);
  setValue("buildingType", listing.building_type);
  setValue("barangay", listing.barangay);
  setValue("address", listing.address);
  setValue("landmark", listing.landmark);
  setValue("phone", listing.phone);
  setValue("messengerUrl", listing.messenger_url);
  setValue("availabilityStatus", listing.availability_status);
  setValue("curfew", listing.curfew);
  setValue(
    "amenities",
    Array.isArray(listing.amenities)
      ? listing.amenities.join(", ")
      : (listing.amenities ?? ""),
  );

  setValue(
    "occupancyPreferences",
    Array.isArray(listing.occupancy_preferences)
        ? listing.occupancy_preferences.join(", ")
        : (listing.occupancy_preferences ?? "")
);

  existingPhotos = normalizePhotos(listing.photos);
  document.getElementById("photoFiles").value = "";
  renderExistingPhotos();

  setValue("gpsLatitude", "");
  setValue("gpsLongitude", "");

  document.getElementById("saveDraftButton").textContent = "Save draft";
  document.getElementById("publishButton").textContent =
    listing.publication_status === "published"
      ? "Save and keep published"
      : "Publish listing";

    await loadPrivateGPS(listing.id);
  window.scrollTo({ top: 0, behavior: "smooth" });
}


async function loadPrivateGPS(listingId) {
  if (!listingId || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("listing_private_details")
    .select("exact_gps")
    .eq("listing_id", listingId)
    .maybeSingle();

  if (error) {
    console.error("Private GPS could not be loaded:", error.message);

    showPageMessage(
      "Listing loaded, but private GPS could not be retrieved. Check the GPS table permissions.",
      "error",
    );

    return;
  }

  if (!data?.exact_gps || typeof data.exact_gps !== "string") {
    return;
  }

  const parts = data.exact_gps.split(",");

  if (parts.length !== 2) return;

  const latitude = Number(parts[0].trim());
  const longitude = Number(parts[1].trim());

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    console.error("Invalid private GPS coordinates received.");
    return;
  }

  setValue("gpsLatitude", latitude);
  setValue("gpsLongitude", longitude);
}


function validateGPS() {
  const latitude = getValue("gpsLatitude").trim();
  const longitude = getValue("gpsLongitude").trim();

  if ((latitude === "") !== (longitude === "")) {
    throw new Error("Enter both GPS coordinates, or leave both blank.");
  }

  if (latitude === "" && longitude === "") {
    return null;
  }

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new Error("Please enter valid latitude and longitude values.");
  }

  return `${lat},${lng}`;
}

async function savePrivateGPS(listingId, exactGPS) {
  if (!listingId || typeof listingId !== "string") {
    throw new Error("A valid listing ID is required.");
  }

  if (!exactGPS) {
    const { error } = await supabaseClient
      .from("listing_private_details")
      .delete()
      .eq("listing_id", listingId);

    if (error) throw error;
    return;
  }

  const { error } = await supabaseClient
    .from("listing_private_details")
    .upsert(
      {
        listing_id: listingId,
        exact_gps: exactGPS,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "listing_id" },
    );

  if (error) throw error;
}

async function saveListing(publicationStatus) {
  if (saving) return;

  saving = true;

  const draftButton = document.getElementById("saveDraftButton");
  const publishButton = document.getElementById("publishButton");

  draftButton.disabled = true;
  publishButton.disabled = true;

  try {
    showPageMessage("Saving listing...");

    const exactGPS = validateGPS();
    const listingData = collectListingData(publicationStatus);

    let listingId = editingListingId;

    if (!listingId) {
      listingId = crypto.randomUUID();
      listingData.id = listingId;

      const { error } = await supabaseClient
        .from("listings")
        .insert(listingData);

      if (error) throw error;
    } else {
      const { data: updatedListing, error } = await supabaseClient
        .from("listings")
        .update(listingData)
        .eq("id", listingId)
        .eq("owner_id", currentUser.id)
        .select("id")
        .maybeSingle();

      if (error) throw error;

      if (!updatedListing) {
        throw new Error(
          "Listing could not be updated. Please refresh and try again."
        );
      }
}
    await savePrivateGPS(listingId, exactGPS);
    editingListingId = listingId;

    // Upload newly selected photos after the listing has been saved.saveL
    await uploadSelectedPhotos(listingId);

    await loadListings();

    const successMessage =
      publicationStatus === "published"
        ? "Listing published successfully!"
        : "Draft saved successfully!";

    showPageMessage(successMessage, "success");
    alert(successMessage);
  } catch (error) {
    console.error("Listing save failed:", error);

    const errorMessage = error.message || "Unable to save this listing.";

    showPageMessage(errorMessage, "error");
    alert("Save failed: " + errorMessage);
  } finally {
    saving = false;
    draftButton.disabled = false;
    publishButton.disabled = false;
  }
}


function collectListingData(publicationStatus) {
  const title = getValue("title").trim();
  const contactName = getValue("contactName").trim();
  const address = getValue("address").trim();
  const barangay = getValue("barangay").trim();
  const landmark = getValue("landmark").trim();

  const priceValue = getValue("price");
  const depositValue = getValue("deposit");
  const advanceValue = getValue("advance");

  const price = priceValue === "" ? null : Number(priceValue);
  const deposit = depositValue === "" ? 0 : Number(depositValue);
  const advance = advanceValue === "" ? 0 : Number(advanceValue);

  const phone = getValue("phone").trim();

  const messengerUrl = getValue("messengerUrl").trim();
  const amenities = getValue("amenities").trim();
  const occupancyPreferences = getValue("occupancyPreferences").trim();

  // Validate location information.
if (address.length > 250) {
  throw new Error("Address cannot exceed 250 characters.");
}

if (barangay.length > 100) {
  throw new Error("Barangay cannot exceed 100 characters.");
}

if (landmark.length > 200) {
  throw new Error("Nearby landmark cannot exceed 200 characters.");
}

// Validate amenities and occupancy preferences.
if (amenities.length > 1000) {
  throw new Error("Amenities cannot exceed 1,000 characters.");
}

if (occupancyPreferences.length > 500) {
  throw new Error("Occupancy preferences cannot exceed 500 characters.");
}

// Validate Messenger URL.
if (messengerUrl) {
  try {
    const url = new URL(messengerUrl);

    const allowedHosts = [
      "m.me",
      "www.messenger.com",
      "messenger.com",
      "www.facebook.com",
      "facebook.com"
    ];

    if (
      url.protocol !== "https:" ||
      !allowedHosts.includes(url.hostname)
    ) {
      throw new Error("Invalid Messenger URL.");
    }

  } catch {
    throw new Error(
      "Please enter a valid HTTPS Facebook or Messenger URL."
    );
  }
}

// Validate publication status.
const allowedPublicationStatuses = [
  "draft",
  "published"
];

if (!allowedPublicationStatuses.includes(publicationStatus)) {
  throw new Error("Invalid publication status.");
}

// Validate dropdown selections.
const roomType = getValue("roomType");
const buildingType = getValue("buildingType");
const availabilityStatus = getValue("availabilityStatus");

const allowedRoomTypes = [
  "solo",
  "roommate",
  "whole"
];

const allowedBuildingTypes = [
  "apartment",
  "house",
  "boarding-house"
];

const allowedAvailabilityStatuses = [
  "Available",
  "Occupied"
];

if (!allowedRoomTypes.includes(roomType)) {
  throw new Error("Please select a valid room setup.");
}

if (!allowedBuildingTypes.includes(buildingType)) {
  throw new Error("Please select a valid building type.");
}

if (!allowedAvailabilityStatuses.includes(availabilityStatus)) {
  throw new Error("Please select a valid availability status.");
}


  // Required text fields.
  if (!title) {
    throw new Error("Please enter a listing title.");
  }

  if (title.length > 150) {
    throw new Error("Listing title cannot exceed 150 characters.");
  }

  if (!contactName) {
    throw new Error("Please enter a contact name.");
  }

  // Validate monthly rent.
if (price !== null && (!Number.isFinite(price) || price < 0)) {
  throw new Error("Please enter a valid monthly rent.");
}

// Monthly rent is mandatory when publishing.
if (publicationStatus === "published") {
  if (price === null || price <= 0) {
    throw new Error("Please enter a valid monthly rent greater than zero.");
  }
}

// Validate deposit and advance.
if (!Number.isFinite(deposit) || deposit < 0) {
  throw new Error("Please enter a valid security deposit.");
}

if (!Number.isFinite(advance) || advance < 0) {
  throw new Error("Please enter a valid advance payment.");
}

  // Basic phone number validation.
  if (phone && !/^[+0-9()\-\s]{7,30}$/.test(phone)) {
    throw new Error("Please enter a valid phone number.");
  }

  return {
    title,
    owner_name: currentProfile.display_name || currentUser.email || "",
    owner_id: currentUser.id,
    publication_status: publicationStatus,

    price,
    deposit,
    advance,

    room_type: roomType,
    building_type: buildingType,
    barangay,
    address,
    landmark,

    contact_name: contactName,
    phone,
    messenger_url: messengerUrl,

    availability_status: availabilityStatus,
    curfew: getValue("curfew").trim(),
    amenities: amenities
    ? amenities.split(",").map(item => item.trim()).filter(Boolean)
    : [],

    occupancy_preferences: occupancyPreferences
      ? occupancyPreferences.split(",").map(item => item.trim()).filter(Boolean)
      : [],

    updated_at: new Date().toISOString(),
  };
}


async function loadListings() {
  listingList.innerHTML = `
    <div class="owner-listing">
        <p>Loading your listings...</p>
    </div>
`;

  const { data, error } = await supabaseClient
    .from("listings")
    .select(
      "id, title, publication_status, price, barangay, address, updated_at",
    )
    .eq("owner_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Listings could not be loaded:", error.message);
    listingList.textContent =
      "Unable to load listings. Check your database permissions.";
    return;
  }

  if (!data || data.length === 0) {
    listingList.innerHTML = `
    <div class="owner-listing">
        <h3>Your next listing starts here</h3>
        <p>You haven't created any listings yet. Create a listing above to get started.</p>
    </div>
`;
    return;
  }

  listingList.innerHTML = data
    .map(
      (listing) => `
        <article class="owner-listing">
            <h3>${escapeHTML(listing.title)}</h3>
            <p>
                Status: <strong>${escapeHTML(listing.publication_status)}</strong>
                · ₱${Number(listing.price).toLocaleString("en-PH")}
            </p>
            <p>${escapeHTML(listing.barangay || listing.address || "")}</p>
            <div class="owner-actions">
                <button class="button" type="button"
                        data-edit-id="${escapeHTML(listing.id)}">
                    Edit
                </button>
                ${
                  listing.publication_status === "published"
                    ? `<button class="button ghost" type="button"
                                   data-status-id="${escapeHTML(listing.id)}"
                                   data-status="draft">Unpublish</button>`
                    : `<button class="button primary" type="button"
                                   data-status-id="${escapeHTML(listing.id)}"
                                   data-status="published">Publish</button>`
                }
            </div>
        </article>
    `,
    )
    .join("");

  listingList.querySelectorAll("[data-edit-id]").forEach((button) => {
    button.addEventListener("click", async () => {
      const listingId = button.dataset.editId;

      button.disabled = true;
      button.textContent = "Loading...";

      try {
        const { data: listing, error } = await supabaseClient
          .from("listings")
          .select("*")
          .eq("id", listingId)
          .eq("owner_id", currentUser.id)
          .single();

        if (error) throw error;

        await fillListingForm(listing);

        showPageMessage(
          "Listing details loaded. You can now edit them.",
          "success",
        );
      } catch (error) {
        console.error("Could not load listing for editing:", error);

        showPageMessage(
          "Unable to load this listing for editing. Please try again.",
          "error",
        );
      } finally {
        button.disabled = false;
        button.textContent = "Edit";
      }
    });
  });


listingList.querySelectorAll("[data-status-id]").forEach((button) => {
  button.addEventListener("click", async () => {
    const listingId = button.dataset.statusId;
    const status = button.dataset.status;

    showListingMessage("");

    if (status === "published") {
      if (!confirm("Publish this listing?")) {
        return;
      }

      // Retrieve the listing's current information.
      const { data: listing, error: fetchError } = await supabaseClient
        .from("listings")
        .select(`
          title,
          price,
          deposit,
          advance,
          room_type,
          building_type,
          availability_status,
          contact_name
        `)
        .eq("id", listingId)
        .eq("owner_id", currentUser.id)
        .single();

      if (fetchError || !listing) {
        showListingMessage(
          fetchError?.message || "Unable to retrieve listing information.",
          "error",
        );
        return;
      }

      // Validate required publication fields.
      if (!listing.title?.trim()) {
        showListingMessage("Please provide a listing title.", "error");
        return;
      }

      if (!listing.contact_name?.trim()) {
        showListingMessage("Please provide a contact name.", "error");
        return;
      }

      if (
        !Number.isFinite(Number(listing.price)) ||
        Number(listing.price) <= 0 ||
        listing.price === null
      ) {
        showListingMessage(
          "Please enter a valid monthly rent greater than zero.",
          "error",
        );
        return;
      }

      if (
        listing.deposit === null ||
        !Number.isFinite(Number(listing.deposit)) ||
        Number(listing.deposit) < 0
      ) {
        showListingMessage("Please enter a valid security deposit.", "error");
        return;
      }

      if (
        listing.advance === null ||
        !Number.isFinite(Number(listing.advance)) ||
        Number(listing.advance) < 0
      ) {
        showListingMessage("Please enter a valid advance payment.", "error");
        return;
      }

      if (!["solo", "roommate", "whole"].includes(listing.room_type)) {
        showListingMessage("Please select a valid room type.", "error");
        return;
      }

      if (
        !["apartment", "house", "boarding-house"].includes(
          listing.building_type,
        )
      ) {
        showListingMessage("Please select a valid building type.", "error");
        return;
      }

      if (
        !["Available", "Occupied"].includes(listing.availability_status)
      ) {
        showListingMessage("Please select a valid availability status.", "error");
        return;
      }
    }


    button.disabled = true;
    button.textContent = "Updating...";

const { data: updatedListing, error: updateError } = await supabaseClient
  .from("listings")
  .update({
    publication_status: status,
    updated_at: new Date().toISOString(),
  })
  .eq("id", listingId)
  .eq("owner_id", currentUser.id)
  .select("id")
  .maybeSingle();

if (updateError) {
  console.error("Listing status update failed:", updateError.message);
  showListingMessage("Unable to update listing status. Please try again.", "error");
  button.disabled = false;
  button.textContent = status === "published" ? "Publish" : "Unpublish";
  return;
}

if (!updatedListing) {
  showListingMessage(
    "Listing could not be updated. Please refresh and try again.",
    "error",
  );
  return;
}


    showListingMessage(
      status === "published"
        ? "Listing published."
        : "Listing returned to draft.",
      "success",
    );

    await loadListings();
  });
});
}

  async function initializeOwnerDashboard() {
    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
      window.location.replace("login.html");
      return;
    }

    currentUser = data.user;

    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("display_name, role, approval_status")
      .eq("id", currentUser.id)
      .maybeSingle();

    if (profileError || !profile) {
      await supabaseClient.auth.signOut();
      window.location.replace("login.html");
      return;
    }

    currentProfile = profile;

    if (profile.role === "admin" && profile.approval_status === "approved") {
      window.location.replace("admin.html");
      return;
    }

    if (profile.role !== "owner" || profile.approval_status !== "approved") {
      await supabaseClient.auth.signOut();
      window.location.replace("login.html");
      return;
    }

    ownerWelcome.textContent = `Welcome, ${profile.display_name || currentUser.email || "Owner"}.`;

    await loadListings();
  }

listingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  saveListing("draft");
});

document.getElementById("publishButton").addEventListener("click", () => {
  if (!listingForm.reportValidity()) return;
  saveListing("published");
});

document.getElementById("newListingButton").addEventListener("click", () => {
  resetListingForm();
  showPageMessage("");
});

document
  .getElementById("ownerLogoutButton")
  .addEventListener("click", async () => {
    const button = document.getElementById("ownerLogoutButton");
    button.disabled = true;

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      showPageMessage("Unable to log out. Please try again.", "error");
      button.disabled = false;
      return;
    }

    window.location.replace("login.html");
  });

initializeOwnerDashboard();
