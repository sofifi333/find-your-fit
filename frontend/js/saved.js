// Makes the Saved Outfits page work: shows every outfit, filters to Saved
// Looks, saves/unsaves, edits, deletes, and compares 2 outfits side by side
// Used on savedOutfits.html (after api.js and looks.js)

requireLogin();
addLogoutLink();

const grid = document.getElementById("outfitGrid");
const countText = document.getElementById("itemCount");
const filterBar = document.getElementById("outfitFilters");
const compareBar = document.getElementById("compareBar");
const compareStatus = document.getElementById("compareStatus");
const startCompareButton = document.getElementById("startCompare");
const compareView = document.getElementById("compareView");
const compareColumns = document.getElementById("compareColumns");

const COMPARE_COUNT = 2; // Phase 1 compares two looks (the backend allows up to 4)

let savedOnly = false;
let comparing = []; // outfit ids picked for comparing

// ---------------------------------------------------------------------
// The list of outfits

async function loadOutfits() {
  try {
    const outfits = await api(
      "/api/outfits" + (savedOnly ? "?saved=true" : ""),
    );
    showOutfits(outfits);
  } catch (err) {
    countText.textContent = err.message;
  }
}

function showOutfits(outfits) {
  grid.innerHTML = "";
  const word = savedOnly ? "saved look" : "outfit";
  countText.textContent = `${outfits.length} ${word}${outfits.length === 1 ? "" : "s"}`;

  if (!outfits.length) {
    const empty = document.createElement("p");
    empty.innerHTML = savedOnly
      ? "No saved looks yet. Compare two outfits and save your favorite."
      : 'No outfits yet. <a href="outfitBuilder.html">Build your first one</a>.';
    grid.appendChild(empty);
  }
  for (const outfit of outfits) grid.appendChild(makeOutfitCard(outfit));
  updateCompareBar();
}

function makeOutfitCard(outfit) {
  const card = document.createElement("div");
  card.className = "clothingCard outfitCard";
  if (comparing.includes(outfit.outfit_id)) card.classList.add("picked");

  const previewBox = document.createElement("div");
  previewBox.className = "outfitPreview";
  previewBox.appendChild(renderLook(outfit.items, outfit.display_mode));

  const details = document.createElement("div");
  details.className = "clothingDetails";
  const name = document.createElement("h3");
  name.textContent = (outfit.is_saved ? "★ " : "") + outfit.name;
  const info = document.createElement("p");
  info.textContent = `${outfit.items.length} piece${outfit.items.length === 1 ? "" : "s"} · ${outfit.items.map((i) => i.name).join(", ")}`;
  details.append(name, info);

  if (outfit.photo_url) {
    const photo = document.createElement("img");
    photo.className = "wornPhoto";
    photo.src = API_BASE + outfit.photo_url;
    photo.alt = `You wearing ${outfit.name}`;
    details.appendChild(photo);
  }

  const actions = document.createElement("div");
  actions.className = "clothingActions";

  const compareButton = document.createElement("button");
  compareButton.textContent = comparing.includes(outfit.outfit_id)
    ? "Picked"
    : "Compare";
  compareButton.addEventListener("click", () =>
    toggleCompare(outfit.outfit_id),
  );

  const saveButton = document.createElement("button");
  saveButton.textContent = outfit.is_saved ? "Unsave" : "Save";
  saveButton.addEventListener("click", () =>
    setSaved(outfit, !outfit.is_saved),
  );

  const editButton = document.createElement("button");
  editButton.textContent = "Edit";
  editButton.addEventListener("click", () => {
    window.location.href = `outfitBuilder.html?edit=${outfit.outfit_id}`;
  });

  const deleteButton = document.createElement("button");
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", () =>
    deleteOutfit(outfit, deleteButton),
  );

  actions.append(compareButton, saveButton, editButton, deleteButton);
  card.append(previewBox, details, actions);
  return card;
}

async function setSaved(outfit, saved) {
  try {
    await api(`/api/outfits/${outfit.outfit_id}/save`, {
      method: "PATCH",
      json: { saved },
    });
    loadOutfits();
    if (!compareView.hidden) showCompare(); // keep the compare view's buttons up to date
  } catch (err) {
    countText.textContent = err.message;
  }
}

async function deleteOutfit(outfit, button) {
  if (button.dataset.armed !== "yes") {
    // click twice to delete
    button.dataset.armed = "yes";
    button.textContent = "Sure?";
    setTimeout(() => {
      button.dataset.armed = "";
      button.textContent = "Delete";
    }, 3000);
    return;
  }
  button.disabled = true;
  try {
    await api(`/api/outfits/${outfit.outfit_id}`, { method: "DELETE" });
    comparing = comparing.filter((id) => id !== outfit.outfit_id);
    loadOutfits();
  } catch (err) {
    button.textContent = err.message;
    button.disabled = false;
  }
}

// All Outfits / Saved Looks buttons
filterBar.querySelectorAll(".categoryButton").forEach((button) => {
  button.addEventListener("click", () => {
    savedOnly = button.dataset.filter === "saved";
    filterBar
      .querySelectorAll(".categoryButton")
      .forEach((b) => b.classList.toggle("active", b === button));
    loadOutfits();
  });
});

// ---------------------------------------------------------------------
// Compare

function toggleCompare(outfitId) {
  if (comparing.includes(outfitId)) {
    comparing = comparing.filter((id) => id !== outfitId);
  } else {
    if (comparing.length === COMPARE_COUNT) comparing.shift(); // replace the oldest pick
    comparing.push(outfitId);
  }
  loadOutfits();
}

function updateCompareBar() {
  compareBar.hidden = comparing.length === 0;
  compareStatus.textContent =
    comparing.length < COMPARE_COUNT
      ? `${comparing.length} of ${COMPARE_COUNT} picked: pick one more outfit to compare`
      : "Ready to compare";
  startCompareButton.disabled = comparing.length < COMPARE_COUNT;
}

async function showCompare() {
  try {
    const outfits = await api(
      `/api/outfits/compare?ids=${comparing.join(",")}`,
    );
    compareColumns.innerHTML = "";
    outfits.forEach((outfit, i) => {
      const column = document.createElement("div");
      column.className = "compareColumn";

      const label = document.createElement("p");
      label.className = "compareLabel";
      label.textContent = `Look ${String.fromCharCode(65 + i)}`; // Look A, Look B
      const name = document.createElement("h3");
      name.textContent = outfit.name;

      const save = document.createElement("button");
      save.type = "button";
      save.textContent = outfit.is_saved ? "★ Saved" : "Save this look";
      save.addEventListener("click", () => setSaved(outfit, !outfit.is_saved));

      column.append(
        label,
        name,
        renderLook(outfit.items, outfit.display_mode),
        save,
      );
      compareColumns.appendChild(column);
    });
    compareView.hidden = false;
    compareView.scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    compareStatus.textContent = err.message;
  }
}

startCompareButton.addEventListener("click", showCompare);
document.getElementById("clearCompare").addEventListener("click", () => {
  comparing = [];
  compareView.hidden = true;
  loadOutfits();
});
document.getElementById("closeCompare").addEventListener("click", () => {
  compareView.hidden = true;
});

loadOutfits();
