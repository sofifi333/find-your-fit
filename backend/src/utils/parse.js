// Small helpers for reading values out of requests
// Form uploads send everything as text, so these turn text into numbers,
// lists and true/false safely

// "5" to 5, anything that isn't a positive whole number is null
function toId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Accepts [1, 2], "[1,2]" (JSON text) or "1,2" and returns [1, 2]
// Duplicates are removed but the order is kept
// Returns null if any value is invalid
function toIdList(value) {
  if (value === undefined || value === null || value === "") return [];
  let list = value;
  if (typeof value === "string") {
    const text = value.trim();
    if (text.startsWith("[")) {
      try {
        list = JSON.parse(text);
      } catch {
        return null;
      }
    } else {
      list = text.split(",");
    }
  }
  if (!Array.isArray(list)) list = [list];

  const ids = [];
  for (const v of list) {
    const id = toId(typeof v === "string" ? v.trim() : v);
    if (!id) return null;
    if (!ids.includes(id)) ids.push(id);
  }
  return ids;
}

// true / "true" / "1" / 1  true  false / "false" / "0" / 0  false else undefined
function toBool(value) {
  if (value === true || value === "true" || value === "1" || value === 1)
    return true;
  if (value === false || value === "false" || value === "0" || value === 0)
    return false;
  return undefined;
}

// Trims text empty becomes null.......... returns undefined if the field wasn't sent at alllll
function optionalText(value) {
  if (value === undefined) return undefined;
  const text = String(value).trim();
  return text === "" ? null : text;
}

// Checks a "YYYY-MM-DD" date is real example it will reject soemthing like 2026-02-30
function isValidDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text || "")) return false;
  const d = new Date(text + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

module.exports = { toId, toIdList, toBool, optionalText, isValidDate };
