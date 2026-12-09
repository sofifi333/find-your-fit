// Login protection for routes
// When a user logs in, the server gives them a "token" (a JWT): a signed
// string that says "this is user 5". The frontend saves it and sends it
// back with every request in a header:
//
//     Authorization: Bearer <token>
//
// requireAuth checks that the token is real and not expired, then puts the
// user on req.user so routes know who is asking. Nobody can fake a token
// without knowing JWT_SECRET from the .env file.

const jwt = require("jsonwebtoken");

const TOKEN_LIFETIME = "7d"; // users stay logged in for a week

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set in backend/.env");
  return s;
}

// Creates a token for a user (used by signup and login)
function createToken(user) {
  return jwt.sign(
    { user_id: user.user_id, username: user.username },
    secret(),
    { expiresIn: TOKEN_LIFETIME },
  );
}

// Middleware: rejects the request with 401 unless a valid token was sent
function requireAuth(req, res, next) {
  const header = req.get("Authorization") || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Please log in first" });
  }

  try {
    const payload = jwt.verify(token, secret());
    req.user = { user_id: payload.user_id, username: payload.username };
    next();
  } catch (err) {
    return res
      .status(401)
      .json({ error: "Your login has expired. Please log in again." });
  }
}

module.exports = { createToken, requireAuth };
