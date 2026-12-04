// Sign up, log in, and "who am I".
//
// Passwords are never stored. bcrypt turns the password into a one-way
// "hash"; at login we hash what the user typed and compare the two.

const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { createToken } = require('../middleware/auth');

const USERNAME_RE = /^[A-Za-z0-9_.]{3,50}$/;           // letters, numbers, _ and .
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;          // simple "something@something.something"
const MIN_PASSWORD = 8;

// Fields that are safe to send back to the browser (never password_hash)
const PUBLIC_USER_FIELDS = `user_id, username, email, eye_color, hair_color, skin_tone,
                            gender, makeup_user, makeup_other, created_at`;

async function findUserById(userId) {
  const [rows] = await pool.query(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE user_id = ?`, [userId]);
  return rows[0] || null;
}

// POST /api/auth/signup   { username, email, password }
async function signup(req, res) {
  const username = String(req.body?.username || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({ error: 'Username must be 3-50 characters: letters, numbers, _ or .' });
  }
  if (!EMAIL_RE.test(email) || email.length > 255) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }
  if (password.length < MIN_PASSWORD) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD} characters` });
  }
  if (password.length > 72) {
    // bcrypt only looks at the first 72 bytes, so longer passwords are misleading
    return res.status(400).json({ error: 'Password must be 72 characters or less' });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, passwordHash]
    );
    const user = await findUserById(result.insertId);
    res.status(201).json({ token: createToken(user), user });
  } catch (err) {
    // UNIQUE columns: the database itself refuses duplicate usernames/emails
    if (err.code === 'ER_DUP_ENTRY') {
      const field = err.message.includes('email') ? 'email' : 'username';
      return res.status(409).json({ error: `That ${field} is already taken` });
    }
    throw err;
  }
}

// POST /api/auth/login   { email, password }
async function login(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const [rows] = await pool.query('SELECT user_id, password_hash FROM users WHERE email = ?', [email]);
  const found = rows[0];

  // Same message whether the email or the password is wrong, so the site
  // doesn't reveal which emails have accounts.
  const ok = found && (await bcrypt.compare(password, found.password_hash));
  if (!ok) return res.status(401).json({ error: 'Invalid email or password' });

  const user = await findUserById(found.user_id);
  res.json({ token: createToken(user), user });
}

// GET /api/auth/me   (logged in) → the current user's account and profile
async function me(req, res) {
  const user = await findUserById(req.user.user_id);
  if (!user) return res.status(401).json({ error: 'Account no longer exists' });
  res.json(user);
}

module.exports = { signup, login, me, findUserById };
