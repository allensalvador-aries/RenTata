
document.addEventListener("DOMContentLoaded", () => {
    const rows = document.getElementById("applicationsRows");
    const message = document.getElementById("applicationsMessage");
    const refreshButton = document.getElementById("refreshApplicationsBtn");

    if (!rows || !message || !refreshButton) {
        console.error("Owner Applications HTML elements were not found.");
        return;
    }

    async function loadApplications() {
        refreshButton.disabled = true;
        message.textContent = "Loading applications...";
        rows.replaceChildren();

        try {
            const { data, error } = await supabaseClient.rpc(
                "get_owner_applications"
            );

            if (error) throw error;

            if (!data || data.length === 0) {
                message.textContent = "No owner applications found.";
                return;
            }

            message.textContent = `Found ${data.length} owner application(s).`;

            data.forEach((application) => {
                const row = document.createElement("tr");

                // Applicant name
                const nameCell = document.createElement("td");
                nameCell.textContent = application.display_name || "Unnamed owner";
                row.appendChild(nameCell);

                // Email
                const emailCell = document.createElement("td");
                emailCell.textContent = application.email || "No email available";
                row.appendChild(emailCell);

                // Registration date
                const dateCell = document.createElement("td");
                const date = new Date(application.created_at);

                dateCell.textContent = application.created_at
                    ? date.toLocaleDateString()
                    : "Unknown";
                row.appendChild(dateCell);

                // Application status
                const statusCell = document.createElement("td");
                const statusBadge = document.createElement("span");

                statusBadge.className =
                    "application-status " + application.approval_status;

                statusBadge.textContent = application.approval_status;
                statusCell.appendChild(statusBadge);
                row.appendChild(statusCell);

                // Action buttons
                const actionsCell = document.createElement("td");
                actionsCell.className = "application-actions";

                if (application.approval_status === "pending") {
                    const approveButton = document.createElement("button");
                    approveButton.type = "button";
                    approveButton.className = "button";
                    approveButton.textContent = "Approve";

                    const rejectButton = document.createElement("button");
                    rejectButton.type = "button";
                    rejectButton.className = "button ghost";
                    rejectButton.textContent = "Reject";

                    approveButton.addEventListener("click", () => {
                        updateApplication(
                            application.id,
                            "approved",
                            approveButton,
                            rejectButton
                        );
                    });

                    rejectButton.addEventListener("click", () => {
                        if (!confirm(
                            `Are you sure you want to reject ${application.display_name || "this owner"}?`
                        )) {
                            return;
                        }

                        updateApplication(
                            application.id,
                            "rejected",
                            approveButton,
                            rejectButton
                        );
                    });

                    actionsCell.append(approveButton, rejectButton);
                } else {
                    actionsCell.textContent = "No actions available";
                }

                row.appendChild(actionsCell);
                rows.appendChild(row);
            });
        } catch (error) {
            console.error("Failed to load owner applications:", error);
            message.textContent =
                "Could not load applications: " + error.message;
        } finally {
            refreshButton.disabled = false;
        }
    }

    async function updateApplication(
        userId,
        newStatus,
        approveButton,
        rejectButton
    ) {
        approveButton.disabled = true;
        rejectButton.disabled = true;
        message.textContent = `Updating application to ${newStatus}...`;

        try {
            const { error } = await supabaseClient.rpc(
                "set_owner_approval",
                {
                    target_user_id: userId,
                    new_status: newStatus
                }
            );

            if (error) throw error;

            message.textContent =
                `Application successfully ${newStatus}.`;

            await loadApplications();
        } catch (error) {
            console.error("Failed to update owner application:", error);
            message.textContent =
                "Could not update application: " + error.message;

            approveButton.disabled = false;
            rejectButton.disabled = false;
        }
    }

    refreshButton.addEventListener("click", loadApplications);

    loadApplications();
});
