
const loginPage = "login.html";

// Hide the page until the user's admin permissions are checked.
document.documentElement.style.visibility = "hidden";

async function checkAdminSession() {
    try {
        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error || !data.session) {
            window.location.replace(loginPage);
            return;
        }

        const user = data.session.user;

        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("role")
                .eq("id", user.id)
                .maybeSingle();

        if (profileError || !profile) {
            showAccessMessage(
                "Unable to verify your account",
                "We could not verify your account permissions. Please try again later."
            );
            return;
        }

        if (profile.role !== "admin") {
            showAccessMessage(
                "Admin access only",
                "You are signed in, but your account does not have administrator permissions."
            );
            return;
        }

        // Show the admin page after verification succeeds.
        document.documentElement.style.visibility = "visible";

    } catch (error) {
        console.error("Admin session check failed:", error);

        showAccessMessage(
            "Something went wrong",
            "We could not verify your session. Please refresh the page or sign in again."
        );
    }
}

// One logout handler for the entire page.
document.addEventListener("click", async (event) => {
    const logoutButton = event.target.closest("#logoutButton");

    if (!logoutButton) {
        return;
    }

    logoutButton.disabled = true;
    logoutButton.textContent = "Logging out...";

    try {
        const { error } =
            await supabaseClient.auth.signOut();

        if (error) {
            throw error;
        }

        window.location.replace(loginPage);

    } catch (error) {
        console.error("Logout failed:", error);

        alert("Could not log out: " + error.message);

        logoutButton.disabled = false;
        logoutButton.textContent = "Log Out";
    }
});

function showAccessMessage(title, description) {
    document.documentElement.style.visibility = "visible";

    document.body.replaceChildren();

    const main = document.createElement("main");
    const heading = document.createElement("h1");
    const paragraph = document.createElement("p");
    const button = document.createElement("button");

    main.style.cssText =
        "max-width:600px;margin:80px auto;padding:24px;" +
        "text-align:center;font-family:Arial,sans-serif;";

    heading.textContent = title;
    paragraph.textContent = description;
    button.textContent = "Return to RenTata";

    button.addEventListener("click", () => {
        window.location.replace("index.html");
    });

    main.append(heading, paragraph, button);
    document.body.replaceChildren(main);
}

document.addEventListener("DOMContentLoaded", checkAdminSession);
