const logoutButton = document.getElementById("ownerLogoutButton");

if (logoutButton && window.supabaseClient) {
    // Hide the button until we confirm a signed-in session.
    logoutButton.style.display = "none";

    async function updateLogoutButton() {
    const ownerNavLink = document.getElementById("ownerNavLink");
    const adminNavLink = document.getElementById("adminNavLink");
    const loginNavLink = document.getElementById("loginNavLink");

    try {
        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error) throw error;

        const session = data.session;

        // Show Log In only when no session exists.
        if (loginNavLink) {
            loginNavLink.hidden = !!session;
        }

        // Show Logout only when signed in.
        logoutButton.style.display = session
            ? "inline-flex"
            : "none";

        // Keep role-specific links hidden by default.
        if (ownerNavLink) ownerNavLink.hidden = true;
        if (adminNavLink) adminNavLink.hidden = true;

        if (!session) return;

        // Retrieve the user's verified role and approval status.
        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("role, approval_status")
                .eq("id", session.user.id)
                .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) return;

        const approved = profile.approval_status === "approved";

        if (approved && profile.role === "owner") {
            if (ownerNavLink) ownerNavLink.hidden = false;
        }

        if (approved && profile.role === "admin") {
            if (adminNavLink) adminNavLink.hidden = false;
        }

    } catch (error) {
        console.error("Could not check login session:", error);

        logoutButton.style.display = "none";

        if (ownerNavLink) ownerNavLink.hidden = true;
        if (adminNavLink) adminNavLink.hidden = true;
        if (loginNavLink) loginNavLink.hidden = false;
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