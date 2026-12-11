// Makes the dashboard show the user's real numbers
// Used on dashboard.html (after api.js)

requireLogin();
addLogoutLink();

async function loadDashboard() {
  try {
    const [me, stats] = await Promise.all([
      api("/api/auth/me"),
      api("/api/stats"),
    ]);

    // Welcome the user by name
    const heading = document.querySelector(".dashboardWelcome h1");
    if (heading)
      heading.textContent = `Welcome to Your Closet, ${me.username}!`;

    // The three stat cards, in the order Kiara laid them out
    const numbers = document.querySelectorAll(".statCard h3");
    const values = [stats.clothing_items, stats.outfits, stats.saved_looks];
    numbers.forEach((el, i) => {
      if (values[i] !== undefined) el.textContent = values[i];
    });

    // Once they have clothes, the "closet is waiting" message changes
    const empty = document.querySelector(".emptyCloset");
    if (empty && stats.clothing_items > 0) {
      empty.querySelector("h3").textContent =
        `You have ${stats.clothing_items} item${stats.clothing_items === 1 ? "" : "s"} in your closet`;
      empty.querySelector("p").textContent =
        "Keep adding pieces, or start building outfits";
    }
  } catch (err) {
    console.error(err);
  }
}

// The Add Clothing buttons on the dashboard open the form on the closet page
document.querySelectorAll('a[href="closet.html"].heroButton').forEach((a) => {
  a.href = "closet.html#add";
});

loadDashboard();
