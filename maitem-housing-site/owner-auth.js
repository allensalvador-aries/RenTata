const logoutButton = document.getElementById("ownerLogoutButton");

if (logoutButton && window.supabaseClient) {
    // Hide the button until we confirm a signed-in session.
    logoutButton.style.display = "none";

    async function updateLogoutButton() {
        try {
            const { data, error } =
                await supabaseClient.auth.getSession();

            if (error) throw error;

            // Show Logout only when a session exists.
            logoutButton.style.display = data.session
                ? "inline-flex"
                : "none";
        } catch (error) {
            console.error("Could not check login session:", error);
            logoutButton.style.display = "none";
        }
    }

    updateLogoutButton();

    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        const originalText = logoutButton.textContent;
        logoutButton.textContent = "Logging out...";

        try {
            const { error } =
                await supabaseClient.auth.signOut();

            if (error) throw error;

            // Return to the public homepage after logout.
            window.location.replace("login.html");
        } catch (error) {
            console.error("Logout failed:", error);

            alert("Unable to log out. Please try again.");

            logoutButton.disabled = false;
            logoutButton.textContent = originalText;
        }
    });
}