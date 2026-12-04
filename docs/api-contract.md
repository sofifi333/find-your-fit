# Find Your Fit: API guide

How the frontend talks to the backend. Every URL below starts with the
server address, e.g. `http://localhost:3000`.

**Easiest setup:** run the backend (`npm run dev` in `backend/`) and open the
pages through it: `http://localhost:3000/login.html`. The backend serves the
`frontend/` folder, so pages and API share one address and you can call
`fetch('/api/...')` with no host.

All responses are JSON. Errors always look like `{ "error": "message to show the user" }`.

| Status | Meaning |
|---|---|
| 200 / 201 | OK / created |
| 204 | Deleted (no body) |
| 400 | Something in the request is wrong; show `error` to the user |
| 401 | Not logged in, or login expired → send the user to `login.html` |
| 404 | Not found (or it belongs to another user) |
| 409 | Username or email already taken |

---

## Logging in and the token

Signup and login return a **token**. Save it, and send it with every other request.

```js
// login.html
const res = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const data = await res.json();
if (!res.ok) { showError(data.error); return; }
localStorage.setItem('token', data.token);
window.location.href = 'dashboard.html';
```

A helper to put in a shared `api.js` and use everywhere:

```js
async function api(path, options = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(path, {
    ...options,
    headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) { window.location.href = 'login.html'; return; }
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

// JSON request:  api('/api/profile', { method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...}) })
// Photo upload:  api('/api/items', { method: 'POST', body: formData })   ← don't set Content-Type for FormData
```

Log out = `localStorage.removeItem('token')`. Tokens last 7 days.

Demo accounts from `seed.sql` (password `password123`): `donny@example.com`, `sofia@example.com`.

### `POST /api/auth/signup`
Body (JSON): `{ "username", "email", "password" }`
- username: 3–50 characters, letters/numbers/`_`/`.`
- password: 8–72 characters

Returns `201 { "token": "...", "user": { ...see /me } }`, or `409` if taken.

### `POST /api/auth/login`
Body (JSON): `{ "email", "password" }` → `200 { "token", "user" }` or `401 Invalid email or password`

### `GET /api/auth/me` (login required)
```json
{ "user_id": 3, "username": "kiara", "email": "kiara@example.com",
  "eye_color": "green", "hair_color": null, "skin_tone": "olive",
  "gender": "female", "makeup_user": "yes", "makeup_other": null,
  "created_at": "2026-12-04 11:52:10" }
```

---

## Dashboard

### `GET /api/stats`
```json
{ "clothing_items": 5, "outfits": 3, "saved_looks": 1 }
```
These are the three numbers on `dashboard.html`.

---

## My Wardrobe (clothing items)

### `GET /api/categories` (no login needed)
```json
[ { "category_id": 1, "name": "Tops" }, { "category_id": 2, "name": "Bottoms" },
  { "category_id": 3, "name": "Dresses" }, { "category_id": 4, "name": "Outerwear" },
  { "category_id": 5, "name": "Shoes" }, { "category_id": 6, "name": "Accessories" } ]
```
Build the category buttons and the "Add Clothing" dropdown from this list so they always match the database.

### `GET /api/items`
Optional query options (all can be combined):
- `category_id=1`: only that category (leave out for "All")
- `sort=newest | oldest | az | za`: matches the "Sort By" menu (default newest)
- `search=jeans`: matches name, color or brand

```json
[ { "item_id": 8, "name": "White Tee", "color": "White", "brand": null,
    "image_url": "/uploads/items/3f2a9c1e.jpg", "created_at": "2026-12-04 11:52:10",
    "category_id": 1, "category": "Tops" } ]
```
Show the photo with `<img src="${item.image_url}">`.

### `GET /api/items/:id` → one item (same fields)

### `POST /api/items` (photo upload)
Send **FormData**: `photo` (file, required; JPEG/PNG/WebP/HEIC, max 10 MB), `name` (required),
`category_id` (required), `color`, `brand`.

```js
const form = new FormData();
form.append('photo', fileInput.files[0]);
form.append('name', nameInput.value);
form.append('category_id', categorySelect.value);
form.append('color', colorInput.value);
const item = await api('/api/items', { method: 'POST', body: form });
```
Returns `201` with the new item.

### `PUT /api/items/:id` (Edit button)
Send only what changed: JSON `{ "name": "...", "category_id": 2, "color": "...", "brand": "..." }`,
or FormData with a new `photo` (plus any fields) to replace the picture. Returns the updated item.

### `DELETE /api/items/:id` → `204`
Also removes the item from any outfits it was in.

---

## Outfits

An outfit object:
```json
{ "outfit_id": 4, "name": "Coffee run", "display_mode": "figure",
  "photo_url": null, "is_saved": true, "created_at": "2026-12-04 11:52:10",
  "items": [
    { "layer": 0, "item_id": 8, "name": "White Tee", "color": "White", "brand": null,
      "image_url": "/uploads/items/3f2a9c1e.jpg", "category_id": 1, "category": "Tops" },
    { "layer": 1, "item_id": 9, "name": "Blue Jeans", ... } ] }
```
- `display_mode`: `"figure"` = place items on the standard body figure (use `category` to
  pick the spot: Tops → torso, Bottoms → legs, Shoes → feet...); `"stack"` = item photos stacked.
- `layer`: drawing order, 0 first (bottom). The order of `item_ids` you send sets it.
- `photo_url`: optional photo of the user wearing it ("take a photo (optional)").
- `is_saved`: in the user's **Saved Looks**.

### `GET /api/outfits` → all outfits, newest first
### `GET /api/outfits?saved=true` → only Saved Looks
### `GET /api/outfits/:id` → one outfit, plus `"wears": [ { wear_id, worn_on, photo_url, notes } ]`

### `POST /api/outfits` (build an outfit)
JSON: `{ "name": "Coffee run", "item_ids": [8, 9, 11], "display_mode": "figure" }`

With a photo, use FormData and send `item_ids` as text:
```js
const form = new FormData();
form.append('name', 'Coffee run');
form.append('item_ids', JSON.stringify([8, 9, 11]));   // or "8,9,11"
form.append('display_mode', 'stack');
form.append('photo', photoInput.files[0]);              // optional
await api('/api/outfits', { method: 'POST', body: form });
```
Rules: name required, 1–20 items, items must be the user's own. `display_mode` defaults to `stack`.

### `PUT /api/outfits/:id`
Send only what changes: `name`, `display_mode`, `item_ids` (replaces the whole list),
a new `photo` (FormData), or `"remove_photo": true`.

### `PATCH /api/outfits/:id/save`
JSON `{ "saved": true }` to add to Saved Looks, `{ "saved": false }` to remove. Returns the outfit.

### `DELETE /api/outfits/:id` → `204`

### `GET /api/outfits/compare?ids=4,7` (Compare page)
2 to 4 different outfit ids → array of outfits **in the same order** as `ids`.
Use 2 for the Phase 1 side by side, up to 4 for the Phase 2 grid (01–04).
Add a "Save this look" button on each that calls `PATCH .../save`.

### Wear history
- `POST /api/outfits/:id/wears`: FormData or JSON: `worn_on` ("2026-12-04", default today),
  `notes`, optional `photo` (picture of you wearing it) → `201 { wear_id, worn_on, photo_url, notes }`
- `DELETE /api/outfits/:id/wears/:wearId` → `204`

---

## Profile + Color Theory (Phase 2)

### `GET /api/color-theory/options` (no login needed)
The choices for the profile dropdowns:
```json
{ "eye_color": ["blue", "brown", "gray", "green", "hazel"],
  "hair_color": ["black", "blonde", "brown", "gray", "red"],
  "skin_tone": ["deep", "fair", "light", "medium", "olive", "tan"],
  "makeup_user": ["yes", "no", "other"] }
```

### `GET /api/profile` → same as `/api/auth/me`

### `PUT /api/profile`
JSON, send only what changes. Send `""` to clear a field.
```json
{ "eye_color": "green", "hair_color": "red", "skin_tone": "olive",
  "gender": "female", "makeup_user": "other", "makeup_other": "only for events" }
```
`makeup_other` is only kept when `makeup_user` is `"other"`.

### `GET /api/color-theory` (the Color Theory page)
```json
{
  "profile": { "eye_color": "green", "hair_color": "red", "skin_tone": "olive",
               "gender": "female", "makeup_user": "yes" },
  "profile_complete": true,
  "clothing": {
    "by_trait": [
      { "trait": "eye_color", "trait_value": "green",
        "colors": [ { "color_name": "Burgundy", "hex": "#800020", "image_url": null,
                      "reason": "Red-based shades are opposite green...", ... } ] },
      { "trait": "hair_color", "trait_value": "red", "colors": [ ... ] },
      { "trait": "skin_tone", "trait_value": "olive", "colors": [ ... ] } ],
    "top_colors": [
      { "color_name": "Burgundy", "hex": "#800020", "image_url": null,
        "matches": ["eye_color", "skin_tone"] } ]
  },
  "eyeshadow": [ { "color_name": "Plum", "hex": "#8E4585", "reason": "...", ... } ]
}
```
- `by_trait`: sections like *"Since your eyes are green, wear:"*
- `top_colors`: every suggested color, the ones matching more of the profile first
- `eyeshadow`: a list only when `makeup_user` is `"yes"`; otherwise `null`, so hide that section
- `image_url`: stock photo if one was added (see `backend/public/stock/README.md`);
  until then, show a swatch: `<div style="background:${c.hex}">`
- If nothing is filled in, `profile_complete` is `false`, the lists are empty, and
  `message` says to complete the profile.

The suggestions are hardcoded in `database/seed.sql` (table `color_suggestions`)
and are the same for all users. Edit that file to change them.
