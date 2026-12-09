// Shared helpers used by every page that talks to the backend.
// Load this BEFORE the page's own script:
//   <script src="js/api.js"></script>
//   <script src="js/closet.js"></script>

// When the pages are served by the backend (http://localhost:3000/...),
// API calls go to the same address. If someone opens the HTML file directly
// (file://...), fall back to the backend's usual address.
const API_BASE = location.protocol === "file:" ? "http://localhost:3000" : "";

const TOKEN_KEY = "fyf_token";

// The login "wristband". Saved in the browser so the user stays logged in.
function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}
function logout() {
  localStorage.removeItem(TOKEN_KEY);
  window.location.href = "login.html";
}

// Sends a request to the backend and returns the answer.
//   api('/api/items')                                   GET
//   api('/api/items', { method: 'POST', body: form })   upload (FormData)
//   api('/api/auth/login', { method: 'POST', json: {...} })
// Throws an Error with the backend's message if something went wrong
async function api(path, { method = "GET", json, body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  }

  let res;
  try {
    res = await fetch(API_BASE + path, { method, headers, body });
  } catch (err) {
    throw new Error("Could not reach the server. Is the backend running?");
  }

  // Not logged in (or login expired): send them to the login page
  if (res.status === 401 && !path.startsWith("/api/auth/")) {
    logout();
    throw new Error("Please log in");
  }
  if (res.status === 204) return null; // example would be like after a delete

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

// Put at the top of pages that need a logged-in user (closet, dashboard...)
function requireLogin() {
  if (!getToken()) window.location.href = "login.html";
}

// Adds a "Log Out" link to the navigation bar, next to the account icon
function addLogoutLink() {
  const nav = document.querySelector(".navLinks");
  if (!nav) return;
  const link = document.createElement("a");
  link.href = "#";
  link.textContent = "Log Out";
  link.addEventListener("click", (event) => {
    event.preventDefault();
    logout();
  });
  const icon = nav.querySelector(".accountIcon");
  nav.insertBefore(link, icon); // before the icon, or at the end if there isn't one
}

// Shows an error (or clears it when message is empty) just below an element
function showMessage(afterElement, message) {
  let box = afterElement.parentElement.querySelector(".formMessage");
  if (!box) {
    box = document.createElement("p");
    box.className = "formMessage";
    box.setAttribute("role", "alert");
    afterElement.insertAdjacentElement("afterend", box);
  }
  box.textContent = message || "";
  box.hidden = !message;
}
