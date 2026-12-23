
const messageElement = document.getElementById("analyticsMessage");
const rowsElement = document.getElementById("analyticsListingRows");

const totalViewsElement = document.getElementById("totalViews");
const totalCallsElement = document.getElementById("totalCalls");
const totalMessengerElement = document.getElementById("totalMessenger");
const publishedListingsElement =
  document.getElementById("publishedListings");

const periodButtons = document.querySelectorAll("[data-days]");
const logoutButton = document.getElementById("analyticsLogout");

let currentDays = 7;
let currentUser = null;

function showMessage(message, type = "") {
  messageElement.textContent = message;
  messageElement.className = "owner-message";

  if (type) {
    messageElement.classList.add(type);
  }
}

function resetSummary() {
  totalViewsElement.textContent = "—";
  totalCallsElement.textContent = "—";
  totalMessengerElement.textContent = "—";
  publishedListingsElement.textContent = "—";
}

function showError(message) {
  resetSummary();

  rowsElement.replaceChildren();

  const row = document.createElement("tr");
  const cell = document.createElement("td");

  cell.colSpan = 5;
  cell.textContent = message;

  row.appendChild(cell);
  rowsElement.appendChild(row);

  showMessage(message, "error");
}

function addCell(row, value) {
  const cell = document.createElement("td");
  cell.textContent = String(value);
  row.appendChild(cell);
}

async function loadAnalytics(days) {
  currentDays = days;

  periodButtons.forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(Number(button.dataset.days) === days)
    );
  });

  showMessage("Loading your analytics...");
  resetSummary();

  rowsElement.replaceChildren();

  const loadingRow = document.createElement("tr");
  const loadingCell = document.createElement("td");

  loadingCell.colSpan = 5;
  loadingCell.textContent = "Loading listings...";

  loadingRow.appendChild(loadingCell);
  rowsElement.appendChild(loadingRow);

  try {
    // Ask Supabase for analytics belonging to the signed-in owner.
    const { data, error } = await supabaseClient.rpc(
      "get_owner_listing_analytics",
      { p_days: days }
    );

    if (error) {
      throw error;
    }

    const listings = data || [];

    const totals = listings.reduce(
      (result, listing) => {
        result.views += Number(listing.views || 0);
        result.calls += Number(listing.call_clicks || 0);
        result.messenger += Number(listing.messenger_clicks || 0);

        if (listing.publication_status === "published") {
          result.published += 1;
        }

        return result;
      },
      {
        views: 0,
        calls: 0,
        messenger: 0,
        published: 0
      }
    );

    totalViewsElement.textContent = totals.views.toLocaleString();
    totalCallsElement.textContent = totals.calls.toLocaleString();
    totalMessengerElement.textContent =
      totals.messenger.toLocaleString();

    publishedListingsElement.textContent =
      totals.published.toLocaleString();

    rowsElement.replaceChildren();

    if (listings.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 5;
      cell.textContent = "You have no listings to display yet.";

      row.appendChild(cell);
      rowsElement.appendChild(row);
    } else {
      listings.forEach((listing) => {
        const row = document.createElement("tr");

        addCell(row, listing.title || "Untitled listing");
        addCell(row, listing.publication_status || "Unknown");
        addCell(row, Number(listing.views || 0).toLocaleString());
        addCell(row, Number(listing.call_clicks || 0).toLocaleString());
        addCell(
          row,
          Number(listing.messenger_clicks || 0).toLocaleString()
        );

        rowsElement.appendChild(row);
      });
    }

    showMessage(
      `Showing your last ${days} days of recorded activity.`,
      "success"
    );
  } catch (error) {
    console.error("Analytics loading failed:", error);

    showError(
      "Unable to load analytics. Please check your connection and sign-in status."
    );
  }
}

async function initializeAnalytics() {
  try {
    if (!window.supabaseClient) {
      throw new Error("Supabase client is unavailable.");
    }

    const { data: authData, error: authError } =
      await supabaseClient.auth.getUser();

    if (authError || !authData.user) {
      window.location.replace("login.html");
      return;
    }

    currentUser = authData.user;

    // Verify this account is an approved owner.
    const { data: profile, error: profileError } =
      await supabaseClient
        .from("profiles")
        .select("role, approval_status")
        .eq("id", currentUser.id)
        .maybeSingle();

    if (profileError) {
      throw profileError;
    }

    if (
      !profile ||
      profile.role !== "owner" ||
      profile.approval_status !== "approved"
    ) {
      showError("This page is available to approved owner accounts only.");
      return;
    }

    await loadAnalytics(currentDays);
  } catch (error) {
    console.error("Analytics initialization failed:", error);

    showError(
      "Could not verify your account. Please sign in again or try later."
    );
  }
}

periodButtons.forEach((button) => {
  button.addEventListener("click", () => {
    loadAnalytics(Number(button.dataset.days));
  });
});

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  try {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      throw error;
    }

    window.location.replace("login.html");
  } catch (error) {
    console.error("Logout failed:", error);
    showMessage("Could not log out. Please try again.", "error");
    logoutButton.disabled = false;
  }
});

initializeAnalytics();
