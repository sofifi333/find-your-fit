// Draws an outfit ("a look") from its clothing photos
// Used by the Outfit Builder and Saved Outfits pages (after api.js)
//
//   const box = renderLook(items, 'figure');   // or 'stack'
//   someElement.appendChild(box);
//
// "figure": each piece is placed on a simple body outline by its category
//           (accessories at the head, tops on the chest, bottoms on the legs n more)
// "stack":  the photos are stacked on top of each other, in the order picked

// Where each category goes on the figure
const FIGURE_ZONES = {
  Accessories: "head",
  Tops: "torso",
  Outerwear: "torso",
  Dresses: "dress",
  Bottoms: "legs",
  Shoes: "feet",
};

function lookImage(item) {
  const img = document.createElement("img");
  img.src = API_BASE + item.image_url;
  img.alt = item.name;
  img.title = item.name;
  return img;
}

function renderLook(items, mode) {
  const box = document.createElement("div");
  box.className = `look ${mode === "figure" ? "figure" : "stack"}`;

  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "lookEmpty";
    empty.textContent = "Pick clothes from your closet to build a look";
    box.appendChild(empty);
    return box;
  }

  if (mode === "figure") {
    // A plain body outline drawn behind the clothes
    box.innerHTML = `
      <svg class="figureBody" viewBox="0 0 100 220" aria-hidden="true">
        <circle cx="50" cy="20" r="14"/>
        <path d="M30 40 Q50 34 70 40 L78 105 L68 107 L64 70 L64 120 L60 205 L52 205 L50 125 L48 205 L40 205 L36 120 L36 70 L32 107 L22 105 Z"/>
      </svg>`;
    const zones = {};
    for (const name of ["head", "torso", "dress", "legs", "feet"]) {
      zones[name] = document.createElement("div");
      zones[name].className = `zone zone-${name}`;
      box.appendChild(zones[name]);
    }
    items.forEach((item, i) => {
      const img = lookImage(item);
      img.style.zIndex = i + 1; // later picks are drawn on top
      zones[FIGURE_ZONES[item.category] || "torso"].appendChild(img);
    });
  } else {
    items.forEach((item, i) => {
      const img = lookImage(item);
      img.style.zIndex = i + 1;
      box.appendChild(img);
    });
  }
  return box;
}
