// Profile + color theory (Phase 2)
//
// The user fills in eye color, hair color, skin tone, gender and whether
// they wear makeup. The color theory page then shows hardcoded suggestions
// (the same for everyone) from the color_suggestions table that match
// their profile: clothing colors, plus eyeshadow colors if they wear makeup.

const { pool } = require("../config/db");
const { findUserById } = require("./authController");
const { optionalText } = require("../utils/parse");

const TRAITS = ["eye_color", "hair_color", "skin_tone"];
const MAKEUP_CHOICES = ["yes", "no", "other"];

// Valid values for each trait come straight from the suggestions table,
// so adding a new hair color there automatically makes it selectable
async function traitOptions() {
  const [rows] = await pool.query(
    "SELECT DISTINCT trait, trait_value FROM color_suggestions ORDER BY trait, trait_value",
  );
  const options = Object.fromEntries(TRAITS.map((t) => [t, []]));
  for (const row of rows) options[row.trait].push(row.trait_value);
  return options;
}

// GET /api/color-theory/options  (no login needed)
// → the choices for the profile dropdowns
async function getOptions(req, res) {
  res.json({ ...(await traitOptions()), makeup_user: MAKEUP_CHOICES });
}

// GET /api/profile
async function getProfile(req, res) {
  const user = await findUserById(req.user.user_id);
  if (!user) return res.status(401).json({ error: "Account no longer exists" });
  res.json(user);
}

// PUT /api/profile   { eye_color, hair_color, skin_tone, gender, makeup_user, makeup_other }
// Send only the fields you want to change. Send "" to clear one
async function updateProfile(req, res) {
  const body = req.body || {};
  const options = await traitOptions();
  const changes = {};

  for (const trait of TRAITS) {
    if (body[trait] === undefined) continue;
    const value = optionalText(body[trait]);
    const normalized = value === null ? null : value.toLowerCase();
    if (normalized !== null && !options[trait].includes(normalized)) {
      return res
        .status(400)
        .json({
          error: `${trait} must be one of: ${options[trait].join(", ")}`,
        });
    }
    changes[trait] = normalized;
  }

  if (body.gender !== undefined) {
    const gender = optionalText(body.gender);
    if (gender && gender.length > 30)
      return res
        .status(400)
        .json({ error: "gender must be 30 characters or less" });
    changes.gender = gender;
  }

  if (body.makeup_user !== undefined) {
    const makeup = optionalText(body.makeup_user);
    const normalized = makeup === null ? null : makeup.toLowerCase();
    if (normalized !== null && !MAKEUP_CHOICES.includes(normalized)) {
      return res
        .status(400)
        .json({ error: "makeup_user must be yes, no or other" });
    }
    changes.makeup_user = normalized;
    if (normalized !== "other") changes.makeup_other = null; // only kept for "other"
  }

  if (body.makeup_other !== undefined && changes.makeup_other !== null) {
    const other = optionalText(body.makeup_other);
    if (other && other.length > 100)
      return res
        .status(400)
        .json({ error: "makeup_other must be 100 characters or less" });
    changes.makeup_other = other;
  }

  if (Object.keys(changes).length === 0)
    return res.status(400).json({ error: "Nothing to update" });

  const columns = Object.keys(changes)
    .map((col) => `${col} = ?`)
    .join(", ");
  await pool.query(`UPDATE users SET ${columns} WHERE user_id = ?`, [
    ...Object.values(changes),
    req.user.user_id,
  ]);
  res.json(await findUserById(req.user.user_id));
}

// GET /api/color-theory
// suggestions for the logged-in user's profile
async function getSuggestions(req, res) {
  const user = await findUserById(req.user.user_id);
  if (!user) return res.status(401).json({ error: "Account no longer exists" });

  const profile = {
    eye_color: user.eye_color,
    hair_color: user.hair_color,
    skin_tone: user.skin_tone,
    gender: user.gender,
    makeup_user: user.makeup_user,
  };
  const filled = TRAITS.filter((t) => user[t]);
  const showEyeshadow = user.makeup_user === "yes";

  if (filled.length === 0) {
    return res.json({
      profile,
      profile_complete: false,
      message:
        "Add your eye color, hair color or skin tone to your profile to see suggestions",
      clothing: { by_trait: [], top_colors: [] },
      eyeshadow: showEyeshadow ? [] : null,
    });
  }

  // One query for all matching suggestions: (trait = 'eye_color' AND trait_value = 'green') OR
  const conditions = filled
    .map(() => "(trait = ? AND trait_value = ?)")
    .join(" OR ");
  const params = filled.flatMap((t) => [t, user[t]]);
  const [rows] = await pool.query(
    `SELECT suggestion_id, trait, trait_value, kind, color_name, hex, image_url, reason
     FROM color_suggestions WHERE ${conditions}
     ORDER BY FIELD(trait, 'eye_color', 'hair_color', 'skin_tone'), suggestion_id`,
    params,
  );

  const clothingRows = rows.filter((r) => r.kind === "clothing");

  // Grouped by trait: "Because your eyes are green: Burgundy, Plum, Mauve"
  const byTrait = filled.map((trait) => ({
    trait,
    trait_value: user[trait],
    colors: clothingRows.filter((r) => r.trait === trait),
  }));

  // Colors recommended for more than one trait rank first
  const tally = new Map();
  for (const r of clothingRows) {
    const key = r.color_name;
    if (!tally.has(key))
      tally.set(key, {
        color_name: r.color_name,
        hex: r.hex,
        image_url: r.image_url,
        matches: [],
      });
    tally.get(key).matches.push(r.trait);
  }
  const topColors = [...tally.values()].sort(
    (a, b) => b.matches.length - a.matches.length,
  );

  res.json({
    profile,
    profile_complete: filled.length === TRAITS.length,
    clothing: { by_trait: byTrait, top_colors: topColors },
    // null = don't show the eyeshadow section (user doesn't wear makeup)
    eyeshadow: showEyeshadow
      ? rows.filter((r) => r.kind === "eyeshadow")
      : null,
  });
}

module.exports = { getOptions, getProfile, updateProfile, getSuggestions };
