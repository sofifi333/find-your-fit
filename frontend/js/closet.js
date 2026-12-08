// Makes the My Closet page work: shows the user's real clothes, and makes
// Add Clothing, Edit, Delete, search, Sort By and the category buttons work.
// Used on closet.html (after api.js).

requireLogin();
addLogoutLink();

// Elements from Kiara's page
const grid = document.querySelector('.clothingGrid');
const countText = document.getElementById('itemCount');
const searchBox = document.getElementById('closetSearch');
const sortMenu = document.getElementById('closetSort');
const categoryBar = document.querySelector('.closetCategories');
const addButton = document.querySelector('.closetIntro .heroButton');
const formSection = document.querySelector('.addClothing');

// What the user is currently looking at
let categories = [];
let selectedCategory = null; // null = "All"
let editingItem = null;      // the item being edited, or null when adding

// ---------------------------------------------------------------------
// Showing the clothes
// ---------------------------------------------------------------------

async function loadItems() {
  const params = new URLSearchParams();
  if (selectedCategory) params.set('category_id', selectedCategory);
  if (sortMenu.value) params.set('sort', sortMenu.value);
  if (searchBox.value.trim()) params.set('search', searchBox.value.trim());

  try {
    const items = await api('/api/items?' + params);
    showItems(items);
  } catch (err) {
    countText.textContent = err.message;
  }
}

function showItems(items) {
  grid.innerHTML = '';
  countText.textContent = `${items.length} clothing item${items.length === 1 ? '' : 's'}`;
  for (const item of items) grid.appendChild(makeCard(item));
}

// Builds one card in the same layout as Kiara's example cards.
// Text is set with textContent, never innerHTML, so names typed by users
// can't inject code into the page.
function makeCard(item) {
  const card = document.createElement('div');
  card.className = 'clothingCard';

  const imageBox = document.createElement('div');
  imageBox.className = 'clothingImage';
  const img = document.createElement('img');
  img.src = API_BASE + item.image_url;
  img.alt = item.name;
  imageBox.appendChild(img);

  const details = document.createElement('div');
  details.className = 'clothingDetails';
  const name = document.createElement('h3');
  name.textContent = item.name;
  const info = document.createElement('p');
  info.textContent = [item.category, item.color, item.brand].filter(Boolean).join(' · ');
  details.append(name, info);

  const actions = document.createElement('div');
  actions.className = 'clothingActions';
  const editButton = document.createElement('button');
  editButton.textContent = 'Edit';
  editButton.addEventListener('click', () => openForm(item));
  const deleteButton = document.createElement('button');
  deleteButton.textContent = 'Delete';
  deleteButton.addEventListener('click', () => deleteItem(item, deleteButton));
  actions.append(editButton, deleteButton);

  card.append(imageBox, details, actions);
  return card;
}

async function deleteItem(item, button) {
  // Click Delete once to arm it, again to confirm (no pop-up needed)
  if (button.dataset.armed !== 'yes') {
    button.dataset.armed = 'yes';
    button.textContent = 'Click again to delete';
    setTimeout(() => {
      button.dataset.armed = '';
      button.textContent = 'Delete';
    }, 3000);
    return;
  }
  button.disabled = true;
  try {
    await api(`/api/items/${item.item_id}`, { method: 'DELETE' });
    loadItems();
  } catch (err) {
    button.textContent = err.message;
    button.disabled = false;
  }
}

// ---------------------------------------------------------------------
// Category buttons, search and sort
// ---------------------------------------------------------------------

// Rebuilds the category buttons from the database, so they always match it
// (this also adds Dresses and Outerwear)
function showCategoryButtons() {
  categoryBar.innerHTML = '';
  const choices = [{ category_id: null, name: 'All' }, ...categories];
  for (const choice of choices) {
    const button = document.createElement('button');
    button.className = 'categoryButton';
    if (choice.category_id === selectedCategory) button.classList.add('active');
    button.textContent = choice.name;
    button.addEventListener('click', () => {
      selectedCategory = choice.category_id;
      showCategoryButtons();
      loadItems();
    });
    categoryBar.appendChild(button);
  }
}

// Search waits until the user stops typing for a moment
let searchTimer;
searchBox.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadItems, 250);
});
sortMenu.addEventListener('change', loadItems);

// ---------------------------------------------------------------------
// Add / Edit form (shown in the empty "addClothing" section)
// ---------------------------------------------------------------------

formSection.id = 'addClothing';
formSection.hidden = true;
formSection.innerHTML = `
  <form id="clothingForm" class="clothingForm">
    <h2 id="clothingFormTitle">Add Clothing</h2>

    <label for="itemPhoto">Photo</label>
    <input type="file" id="itemPhoto" name="photo" accept="image/jpeg,image/png,image/webp,image/heic">

    <label for="itemName">Name</label>
    <input type="text" id="itemName" name="name" maxlength="100" required>

    <label for="itemCategory">Category</label>
    <select id="itemCategory" name="category_id" required></select>

    <label for="itemColor">Color (optional)</label>
    <input type="text" id="itemColor" name="color" maxlength="30">

    <label for="itemBrand">Brand (optional)</label>
    <input type="text" id="itemBrand" name="brand" maxlength="50">

    <div class="clothingFormButtons">
      <button type="submit" id="clothingFormSave">Save</button>
      <button type="button" id="clothingFormCancel">Cancel</button>
    </div>
  </form>`;

const form = document.getElementById('clothingForm');
const photoInput = document.getElementById('itemPhoto');
const nameInput = document.getElementById('itemName');
const categorySelect = document.getElementById('itemCategory');
const colorInput = document.getElementById('itemColor');
const brandInput = document.getElementById('itemBrand');

function fillCategorySelect() {
  categorySelect.innerHTML = '';
  for (const c of categories) {
    const option = document.createElement('option');
    option.value = c.category_id;
    option.textContent = c.name;
    categorySelect.appendChild(option);
  }
}

// item = null → adding a new one; item = {...} → editing that one
function openForm(item) {
  editingItem = item;
  form.reset();
  showMessage(form.querySelector('.clothingFormButtons'), '');
  document.getElementById('clothingFormTitle').textContent = item ? `Edit ${item.name}` : 'Add Clothing';
  // A photo is required when adding; when editing, leave it empty to keep the old one
  photoInput.required = !item;
  if (item) {
    nameInput.value = item.name;
    categorySelect.value = item.category_id;
    colorInput.value = item.color || '';
    brandInput.value = item.brand || '';
  }
  formSection.hidden = false;
  formSection.scrollIntoView({ behavior: 'smooth' });
  nameInput.focus({ preventScroll: true });
}

function closeForm() {
  formSection.hidden = true;
  editingItem = null;
}

addButton.addEventListener('click', () => openForm(null));
document.getElementById('clothingFormCancel').addEventListener('click', closeForm);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const saveButton = document.getElementById('clothingFormSave');
  const buttons = form.querySelector('.clothingFormButtons');
  saveButton.disabled = true;
  saveButton.textContent = 'Saving...';
  showMessage(buttons, '');

  // FormData packs the fields and the photo file together, ready to upload
  const data = new FormData(form);
  if (editingItem && !photoInput.files.length) data.delete('photo'); // keep the old photo

  try {
    if (editingItem) {
      await api(`/api/items/${editingItem.item_id}`, { method: 'PUT', body: data });
    } else {
      await api('/api/items', { method: 'POST', body: data });
    }
    closeForm();
    loadItems();
  } catch (err) {
    showMessage(buttons, err.message);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = 'Save';
  }
});

// ---------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------

async function start() {
  grid.innerHTML = '';            // remove the three example cards
  countText.textContent = 'Loading...';
  try {
    categories = await api('/api/categories');
    showCategoryButtons();
    fillCategorySelect();
  } catch (err) {
    countText.textContent = err.message;
    return;
  }
  loadItems();
  if (location.hash === '#add') openForm(null); // e.g. from the dashboard's "Add Clothing" button
}

start();
