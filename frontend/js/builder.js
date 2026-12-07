// Makes the Outfit Builder page work.
// Click clothes to add them to the look (click again to take them out),
// name it, pick how it's shown, and save.
// Opening outfitBuilder.html?edit=5 edits outfit #5 instead of making a new one.
// Used on outfitBuilder.html (after api.js and looks.js).

requireLogin();
addLogoutLink();

const pickGrid = document.getElementById('pickGrid');
const countText = document.getElementById('itemCount');
const categoryBar = document.getElementById('builderCategories');
const preview = document.getElementById('lookPreview');
const form = document.getElementById('outfitForm');
const nameInput = document.getElementById('outfitName');
const photoInput = document.getElementById('outfitPhoto');
const saveButton = document.getElementById('saveOutfit');

let allItems = [];       // everything in the user's closet
let picked = [];         // the items in the look, in the order they were clicked
let categoryFilter = null;
const editId = new URLSearchParams(location.search).get('edit');

function currentMode() {
  return form.querySelector('input[name="display_mode"]:checked').value;
}

// ---------------------------------------------------------------------
// The closet side
// ---------------------------------------------------------------------

function showCloset() {
  const visible = categoryFilter
    ? allItems.filter((item) => item.category_id === categoryFilter)
    : allItems;
  pickGrid.innerHTML = '';
  countText.textContent = allItems.length
    ? `${picked.length} of ${allItems.length} pieces picked`
    : '';

  if (!allItems.length) {
    const empty = document.createElement('p');
    empty.innerHTML = 'Your closet is empty. <a href="closet.html#add">Add some clothes</a> first.';
    pickGrid.appendChild(empty);
    return;
  }

  for (const item of visible) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'clothingCard pickCard';
    const position = picked.findIndex((p) => p.item_id === item.item_id);
    if (position >= 0) {
      card.classList.add('picked');
      card.dataset.order = position + 1; // shows 1, 2, 3... on the card
    }
    card.setAttribute('aria-pressed', position >= 0 ? 'true' : 'false');

    const imageBox = document.createElement('div');
    imageBox.className = 'clothingImage';
    const img = document.createElement('img');
    img.src = API_BASE + item.image_url;
    img.alt = '';
    imageBox.appendChild(img);

    const details = document.createElement('div');
    details.className = 'clothingDetails';
    const name = document.createElement('h3');
    name.textContent = item.name;
    const info = document.createElement('p');
    info.textContent = item.category;
    details.append(name, info);

    card.append(imageBox, details);
    card.addEventListener('click', () => togglePick(item));
    pickGrid.appendChild(card);
  }
}

function togglePick(item) {
  const position = picked.findIndex((p) => p.item_id === item.item_id);
  if (position >= 0) picked.splice(position, 1);
  else picked.push(item);
  showCloset();
  showPreview();
}

function showCategoryButtons(categories) {
  categoryBar.innerHTML = '';
  for (const choice of [{ category_id: null, name: 'All' }, ...categories]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'categoryButton';
    if (choice.category_id === categoryFilter) button.classList.add('active');
    button.textContent = choice.name;
    button.addEventListener('click', () => {
      categoryFilter = choice.category_id;
      showCategoryButtons(categories);
      showCloset();
    });
    categoryBar.appendChild(button);
  }
}

// ---------------------------------------------------------------------
// The look side
// ---------------------------------------------------------------------

function showPreview() {
  preview.innerHTML = '';
  preview.appendChild(renderLook(picked, currentMode()));
}

form.querySelectorAll('input[name="display_mode"]').forEach((radio) => {
  radio.addEventListener('change', showPreview);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage(saveButton, '');
  if (!picked.length) {
    showMessage(saveButton, 'Pick at least one piece of clothing');
    return;
  }

  const data = new FormData();
  data.append('name', nameInput.value);
  data.append('display_mode', currentMode());
  data.append('item_ids', JSON.stringify(picked.map((item) => item.item_id)));
  if (photoInput.files.length) data.append('photo', photoInput.files[0]);

  saveButton.disabled = true;
  saveButton.textContent = 'Saving...';
  try {
    if (editId) await api(`/api/outfits/${editId}`, { method: 'PUT', body: data });
    else await api('/api/outfits', { method: 'POST', body: data });
    window.location.href = 'savedOutfits.html';
  } catch (err) {
    showMessage(saveButton, err.message);
    saveButton.disabled = false;
    saveButton.textContent = 'Save Outfit';
  }
});

// ---------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------

async function start() {
  try {
    const [categories, items] = await Promise.all([
      api('/api/categories'),
      api('/api/items?sort=newest'),
    ]);
    allItems = items;
    showCategoryButtons(categories);

    if (editId) {
      // Editing: load the outfit and pre-pick its clothes
      const outfit = await api(`/api/outfits/${editId}`);
      document.getElementById('builderTitle').textContent = `Edit ${outfit.name}`;
      nameInput.value = outfit.name;
      form.querySelector(`input[value="${outfit.display_mode}"]`).checked = true;
      picked = outfit.items
        .map((piece) => allItems.find((item) => item.item_id === piece.item_id))
        .filter(Boolean);
    }
  } catch (err) {
    countText.textContent = err.message;
    return;
  }
  showCloset();
  showPreview();
}

start();
