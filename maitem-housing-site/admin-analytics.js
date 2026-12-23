document.addEventListener("DOMContentLoaded", () => {
  const refreshButton = document.getElementById("refreshAnalyticsBtn");
  const modeSelect = document.getElementById("analyticsMode");
  const periodSelect = document.getElementById("analyticsPeriod");
  const periodField = document.getElementById("analyticsPeriodField");
  const monthField = document.getElementById("analyticsMonthField");
  const monthInput = document.getElementById("analyticsMonth");
  const message = document.getElementById("analyticsMessage");
  const listingRows = document.getElementById("analyticsListingRows");
  const downloadButton = document.getElementById("downloadAnalyticsBtn");

  // The report currently shown on screen (used by the CSV download).
  let lastReport = null;

  if (
    !refreshButton ||
    !modeSelect ||
    !periodSelect ||
    !monthInput ||
    !message ||
    !listingRows
  ) {
    console.warn("RenTata analytics HTML elements were not found.");
    return;
  }

  const numberFormat = new Intl.NumberFormat("en-PH");

  // Get the current month using Philippine time.
  function getManilaMonth() {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "2-digit"
    }).formatToParts(new Date());

    const year = parts.find(part => part.type === "year").value;
    const month = parts.find(part => part.type === "month").value;

    return `${year}-${month}`;
  }

  const currentMonth = getManilaMonth();

  monthInput.max = currentMonth;
  monthInput.value = currentMonth;

  function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
      element.textContent = numberFormat.format(Number(value ?? 0));
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function updateReportControls() {
    const monthly = modeSelect.value === "monthly";

    periodField.hidden = monthly;
    monthField.hidden = !monthly;

    monthInput.required = monthly;
  }

  // Today's date in Philippine time, as YYYY-MM-DD.
  function getManilaDate() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Manila"
    }).format(new Date());
  }

  // One CSV cell. Numbers stay numbers. Text is quoted, and text that a
  // spreadsheet could treat as a formula (starting with = + - @) is neutralised,
  // because listing titles are typed by owners.
  function csvCell(value) {
    if (typeof value === "number") return String(value);

    let text = String(value ?? "");

    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;

    return `"${text.replace(/"/g, '""')}"`;
  }

  function sumOf(listings, field) {
    return listings.reduce((total, item) => total + Number(item[field] || 0), 0);
  }

  function buildReportCsv(report) {
    const generated = getManilaDate();
    const listings = report.listings;
    const totals = report.totals || {};

    const header = [
      "Report",
      "Generated (Asia/Manila)",
      "Listing",
      "Tier",
      "Views",
      "Call clicks",
      "Messenger clicks",
      "Total contact clicks"
    ];

    const rows = listings.map(listing => {
      const calls = Number(listing.calls || 0);
      const messenger = Number(listing.messenger || 0);

      return [
        report.label,
        generated,
        listing.title,
        listing.tier || "Free",
        Number(listing.views || 0),
        calls,
        messenger,
        calls + messenger
      ];
    });

    const totalCalls = Number(totals.calls ?? sumOf(listings, "calls"));
    const totalMessenger = Number(totals.messenger ?? sumOf(listings, "messenger"));

    rows.push([
      report.label,
      generated,
      "TOTAL",
      "",
      Number(totals.views ?? sumOf(listings, "views")),
      totalCalls,
      totalMessenger,
      Number(totals.contacts ?? totalCalls + totalMessenger)
    ]);

    // The leading \uFEFF lets Excel read the file as UTF-8.
    return "\uFEFF" +
      [header, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n") +
      "\r\n";
  }

  function downloadReportCsv() {
    if (!lastReport) return;

    const blob = new Blob([buildReportCsv(lastReport)], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `rentata-report-${lastReport.fileTag}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function loadAnalytics() {
    if (modeSelect.value === "monthly" && !monthInput.value) {
      message.textContent = "Please select a calendar month.";
      return;
    }

    if (
      modeSelect.value === "monthly" &&
      monthInput.value > getManilaMonth()
    ) {
      message.textContent = "Future months cannot be reported yet.";
      return;
    }

    lastReport = null;
    if (downloadButton) downloadButton.disabled = true;

    refreshButton.disabled = true;
    message.textContent = "Loading analytics...";
    listingRows.innerHTML =
      '<tr><td colspan="4">Loading...</td></tr>';

    try {
      let data;
      let error;

      if (modeSelect.value === "monthly") {
        const { data: result, error: rpcError } =
          await window.supabaseClient.rpc(
            "get_admin_monthly_listing_analytics",
            { p_month: `${monthInput.value}-01` }
          );

        data = result;
        error = rpcError;
      } else {
        const { data: result, error: rpcError } =
          await window.supabaseClient.rpc(
            "get_admin_listing_analytics",
            { p_days: Number(periodSelect.value) }
          );

        data = result;
        error = rpcError;
      }

      if (error) throw error;

      const totals = data?.totals ?? {};

      setText("analyticsViews", totals.views);
      setText("analyticsCalls", totals.calls);
      setText("analyticsMessages", totals.messenger);
      setText("analyticsContacts", totals.contacts);

      const listings = data?.listings ?? [];

      const monthlyReport = modeSelect.value === "monthly";
      const reportMonth = data?.month || monthInput.value;
      const reportDays = Number(periodSelect.value);

      lastReport = {
        label: monthlyReport
          ? `Calendar month: ${reportMonth}`
          : `Last ${reportDays} days`,
        fileTag: monthlyReport
          ? reportMonth
          : `last-${reportDays}-days-${getManilaDate()}`,
        totals,
        listings
      };

      if (listings.length === 0) {
        listingRows.innerHTML =
          '<tr><td colspan="4">No listings found for this report.</td></tr>';
      } else {
        listingRows.innerHTML = listings.map(listing => `
          <tr>
            <td>
              <strong>${escapeHtml(listing.title)}</strong>
              <small>${escapeHtml(listing.tier || "Free")}</small>
            </td>
            <td>${numberFormat.format(Number(listing.views || 0))}</td>
            <td>${numberFormat.format(Number(listing.calls || 0))}</td>
            <td>${numberFormat.format(Number(listing.messenger || 0))}</td>
          </tr>
        `).join("");
      }

      if (modeSelect.value === "monthly") {
        message.textContent =
          `Showing ${data.month} activity (${data.timezone || "Asia/Manila"}).`;
      } else {
        message.textContent =
          `Showing the last ${Number(periodSelect.value)} days of recorded events.`;
      }
    } catch (error) {
      console.error("RenTata analytics failed:", error);

      // Use dashes so a failed report is not mistaken for zero activity.
      ["analyticsViews", "analyticsCalls",
       "analyticsMessages", "analyticsContacts"].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.textContent = "—";
      });

      message.textContent =
        "Analytics could not be loaded. Check your admin session and Supabase configuration.";

      listingRows.innerHTML =
        '<tr><td colspan="4">Unable to load analytics.</td></tr>';
    } finally {
      refreshButton.disabled = false;
      if (downloadButton) downloadButton.disabled = !lastReport;
    }
  }

  modeSelect.addEventListener("change", () => {
    updateReportControls();
    loadAnalytics();
  });

  periodSelect.addEventListener("change", loadAnalytics);
  monthInput.addEventListener("change", loadAnalytics);
  refreshButton.addEventListener("click", loadAnalytics);

  if (downloadButton) {
    downloadButton.addEventListener("click", downloadReportCsv);
  }

  updateReportControls();
  loadAnalytics();


  // ===== Monthly owner CSV exports =====
  const ownerSelect = document.getElementById("ownerExportSelect");
  const downloadAllOwnersBtn = document.getElementById("downloadAllOwnersBtn");
  const downloadSelectedOwnerBtn = document.getElementById("downloadSelectedOwnerBtn");
  const ownerExportMessage = document.getElementById("ownerExportMessage");

  let ownerReportData = null;

  function csvValue(value) {
    let text = String(value ?? "");

    // Prevent spreadsheet formula injection from text fields.
    if (/^[=+\-@\t\r]/.test(text)) {
      text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
  }

  function downloadCsv(filename, rows) {
    const csv = "\uFEFF" + rows
      .map(row => row.map(csvValue).join(","))
      .join("\r\n") + "\r\n";

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function safeFilename(value) {
    return String(value || "owner")
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "owner";
  }

  function ownerRows(owner, month, generated) {
    const rows = [
      ["RenTata Monthly Owner Report"],
      ["Reporting month", month],
      ["Time zone", "Asia/Manila"],
      ["Generated date (Asia/Manila)", generated],
      ["Owner", owner.owner_name],
      ["Owner email", owner.owner_email || ""],
      [],
      [
        "Listing ID",
        "Listing",
        "Tier",
        "Views",
        "Call clicks",
        "Messenger clicks",
        "Total contact clicks"
      ]
    ];

    for (const listing of owner.listings || []) {
      rows.push([
        listing.listing_id,
        listing.title,
        listing.tier || "Free",
        Number(listing.views || 0),
        Number(listing.calls || 0),
        Number(listing.messenger || 0),
        Number(listing.contacts ?? (
          Number(listing.calls || 0) +
          Number(listing.messenger || 0)
        ))
      ]);
    }

    const totals = owner.totals || {};
    rows.push([]);
    rows.push([
      "", "TOTAL", "",
      Number(totals.views || 0),
      Number(totals.calls || 0),
      Number(totals.messenger || 0),
      Number(totals.contacts || 0)
    ]);

    return rows;
  }

  async function loadOwnerReports() {
    if (!ownerSelect || !ownerExportMessage) return;

    // Owner reports are calendar-month reports, not rolling-period reports.
    if (modeSelect.value !== "monthly") {
      ownerExportMessage.textContent =
        "Choose Calendar month above to prepare owner reports.";
      ownerSelect.innerHTML = '<option value="">Select a calendar month first</option>';
      downloadSelectedOwnerBtn.disabled = true;
      downloadAllOwnersBtn.disabled = true;
      ownerReportData = null;
      return;
    }

    ownerExportMessage.textContent = "Loading owner reports...";
    downloadAllOwnersBtn.disabled = true;
    downloadSelectedOwnerBtn.disabled = true;
    ownerReportData = null;

    try {
      const { data, error } = await window.supabaseClient.rpc(
        "get_admin_monthly_owner_analytics",
        { p_month: `${monthInput.value}-01` }
      );

      if (error) throw error;

      ownerReportData = data;
      const owners = data?.owners || [];

      ownerSelect.innerHTML = "";

      if (owners.length === 0) {
        ownerSelect.innerHTML = '<option value="">No owners with listings</option>';
        ownerExportMessage.textContent =
          "No owner reports were returned for this month.";
        return;
      }

      for (const owner of owners) {
        const option = document.createElement("option");
        option.value = owner.owner_id;
        option.textContent = owner.owner_name +
          (owner.owner_email ? ` — ${owner.owner_email}` : "");
        ownerSelect.appendChild(option);
      }

      downloadAllOwnersBtn.disabled = false;
      downloadSelectedOwnerBtn.disabled = false;

      ownerExportMessage.textContent =
        `${owners.length} owner report(s) ready for ${data.month}.`;
    } catch (error) {
      console.error("Owner report loading failed:", error);
      ownerExportMessage.textContent =
        "Could not load owner reports. Check your admin session.";
      ownerSelect.innerHTML = '<option value="">Unable to load owners</option>';
    }
  }

  function exportOneOwner(owner) {
    const month = ownerReportData.month;
    const generated = getManilaDate();
    const rows = ownerRows(owner, month, generated);

    downloadCsv(
      `rentata-${month}-owner-${safeFilename(owner.owner_name)}.csv`,
      rows
    );
  }

  if (ownerSelect && downloadAllOwnersBtn &&
      downloadSelectedOwnerBtn && ownerExportMessage) {

    ownerSelect.addEventListener("change", () => {
      downloadSelectedOwnerBtn.disabled =
        !ownerReportData ||
        !ownerReportData.owners?.some(
          owner => owner.owner_id === ownerSelect.value
        );
    });

    downloadSelectedOwnerBtn.addEventListener("click", () => {
      if (!ownerReportData) return;

      const owner = ownerReportData.owners.find(
        item => item.owner_id === ownerSelect.value
      );

      if (owner) exportOneOwner(owner);
    });

    downloadAllOwnersBtn.addEventListener("click", () => {
      if (!ownerReportData) return;

      const generated = getManilaDate();
      const month = ownerReportData.month;
      const rows = [
        [
          "Reporting month",
          "Time zone",
          "Generated date",
          "Owner ID",
          "Owner name",
          "Owner email",
          "Listing ID",
          "Listing",
          "Tier",
          "Views",
          "Call clicks",
          "Messenger clicks",
          "Total contact clicks"
        ]
      ];

      for (const owner of ownerReportData.owners || []) {
        for (const listing of owner.listings || []) {
          rows.push([
            month,
            "Asia/Manila",
            generated,
            owner.owner_id,
            owner.owner_name,
            owner.owner_email || "",
            listing.listing_id,
            listing.title,
            listing.tier || "Free",
            Number(listing.views || 0),
            Number(listing.calls || 0),
            Number(listing.messenger || 0),
            Number(listing.contacts ?? (
              Number(listing.calls || 0) +
              Number(listing.messenger || 0)
            ))
          ]);
        }
      }

      downloadCsv(`rentata-${month}-all-owners.csv`, rows);
    });

    // Load owner reports when the selected month changes.
    monthInput.addEventListener("change", loadOwnerReports);

    // Owner exports require a calendar-month selection.
    modeSelect.addEventListener("change", loadOwnerReports);

    loadOwnerReports();
  }

});