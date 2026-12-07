-- =====================================================================
-- Find Your Fit: sample data for testing
-- Run AFTER schema.sql:  mysql -h 127.0.0.1 -u root -p < database/seed.sql
--
-- Demo logins (all use the password: password123)
--   donny@example.com
--   sofia@example.com
--   kiara@example.com
-- =====================================================================
USE find_your_fit;

-- Categories the site will offer
INSERT INTO categories (name) VALUES
    ('Tops'), ('Bottoms'), ('Dresses'), ('Outerwear'), ('Shoes'), ('Accessories');

-- Two test users. The hash below is bcrypt for "password123".
INSERT INTO users (username, email, password_hash, eye_color, hair_color, skin_tone, gender, makeup_user) VALUES
    ('donny', 'donny@example.com', '$2b$10$8G32XFUCRHJWTIjpRp0CL.JPWYHzW0Af.DN2b5QXf2mD8N95a0l36',
        'brown', 'brown', 'medium', 'male', 'no'),
    ('sofia', 'sofia@example.com', '$2b$10$8G32XFUCRHJWTIjpRp0CL.JPWYHzW0Af.DN2b5QXf2mD8N95a0l36',
        'green', 'blonde', 'light', 'female', 'yes');

-- Donny's wardrobe (user_id 1). category_id matches the order above:
-- 1 Tops, 2 Bottoms, 3 Dresses, 4 Outerwear, 5 Shoes, 6 Accessories
-- Photos are sample pictures in backend/public/samples/ (served at /samples/...).
-- To use different pictures, see backend/public/samples/README.md
INSERT INTO clothing_items (user_id, category_id, name, color, brand, image_url) VALUES
    (1, 1, 'White t-shirt',       'White', 'Uniqlo',  '/samples/white-tee.png'),
    (1, 2, 'Blue jeans',          'Blue',  'Levi''s', '/samples/blue-jeans.png'),
    (1, 4, 'Black denim jacket',  'Black', NULL,      '/samples/black-denim-jacket.png'),
    (1, 5, 'White sneakers',      'White', 'Nike',    '/samples/white-sneakers.png'),
    (1, 2, 'Khaki chinos',        'Tan',   NULL,      '/samples/khaki-chinos.png');

-- Sofia's wardrobe (user_id 2)
INSERT INTO clothing_items (user_id, category_id, name, color, brand, image_url) VALUES
    (2, 3, 'Green sundress',      'Green', NULL,      '/samples/green-sundress.png'),
    (2, 5, 'Brown sandals',       'Brown', NULL,      '/samples/brown-sandals.png');

-- Two more for Donny (items 8 and 9)
INSERT INTO clothing_items (user_id, category_id, name, color, brand, image_url) VALUES
    (1, 1, 'Red flannel',         'Red',   NULL,      '/samples/red-flannel.png'),
    (1, 6, 'Green cap',           'Green', NULL,      '/samples/green-cap.png');

-- Outfits. Outfit 1 is one of Donny's Saved Looks.
INSERT INTO outfits (user_id, name, display_mode, is_saved) VALUES
    (1, 'Casual Friday', 'figure', TRUE),    -- outfit 1
    (1, 'Smart casual',  'stack',  FALSE),   -- outfit 2
    (2, 'Summer day',    'figure', FALSE),   -- outfit 3
    (1, 'Weekend',       'figure', FALSE);   -- outfit 4

-- Which items are in which outfit, and in what layer order
INSERT INTO outfit_items (outfit_id, item_id, layer) VALUES
    (1, 1, 0), (1, 2, 1), (1, 3, 2), (1, 4, 3),   -- Casual Friday: tee, jeans, jacket, sneakers
    (2, 1, 0), (2, 5, 1), (2, 4, 2),              -- Smart casual: tee, chinos, sneakers
    (3, 6, 0), (3, 7, 1),                         -- Summer day: sundress, sandals
    (4, 8, 0), (4, 5, 1), (4, 4, 2), (4, 9, 3);   -- Weekend: flannel, chinos, sneakers, cap

-- Times outfits were worn (no photos in the sample data)
INSERT INTO outfit_wears (outfit_id, worn_on, photo_url, notes) VALUES
    (1, '2026-11-06', NULL, 'Class presentation'),
    (1, '2026-11-13', NULL, NULL),
    (3, '2026-08-20', NULL, 'Beach trip');

-- Kiara's demo account (user 3), with a small closet and one outfit.
-- Added at the end so the IDs above stay the same.
INSERT INTO users (username, email, password_hash, eye_color, hair_color, skin_tone, makeup_user) VALUES
    ('kiara', 'kiara@example.com', '$2b$10$8G32XFUCRHJWTIjpRp0CL.JPWYHzW0Af.DN2b5QXf2mD8N95a0l36',
        'brown', 'black', 'medium', 'yes');

INSERT INTO clothing_items (user_id, category_id, name, color, brand, image_url) VALUES
    (3, 1, 'White t-shirt',       'White', NULL,      '/samples/white-tee.png'),       -- item 10
    (3, 2, 'Blue jeans',          'Blue',  NULL,      '/samples/blue-jeans.png'),      -- item 11
    (3, 3, 'Green sundress',      'Green', NULL,      '/samples/green-sundress.png'),  -- item 12
    (3, 5, 'White sneakers',      'White', NULL,      '/samples/white-sneakers.png'),  -- item 13
    (3, 5, 'Brown sandals',       'Brown', NULL,      '/samples/brown-sandals.png');   -- item 14

INSERT INTO outfits (user_id, name, display_mode, is_saved) VALUES
    (3, 'Everyday', 'figure', FALSE);        -- outfit 5

INSERT INTO outfit_items (outfit_id, item_id, layer) VALUES
    (5, 10, 0), (5, 11, 1), (5, 13, 2);      -- Everyday: tee, jeans, sneakers

-- =====================================================================
-- Color theory suggestions (Phase 2). Hardcoded, the same for all users.
-- To show stock photos, put images in backend/public/stock/ and set
-- image_url, e.g. UPDATE color_suggestions SET image_url = '/stock/coral-top.jpg' WHERE ...
-- =====================================================================
INSERT INTO color_suggestions (trait, trait_value, kind, color_name, hex, reason) VALUES
-- ---- Eye color → clothing
('eye_color', 'blue',  'clothing', 'Coral',        '#FF7F50', 'Warm orange tones are opposite blue on the color wheel, so they make blue eyes stand out'),
('eye_color', 'blue',  'clothing', 'Rust',         '#B7410E', 'Earthy orange contrasts with and brightens blue eyes'),
('eye_color', 'blue',  'clothing', 'Camel',        '#C19A6B', 'A soft warm neutral that lets blue eyes be the focus'),
('eye_color', 'green', 'clothing', 'Burgundy',     '#800020', 'Red-based shades are opposite green, so they make green eyes pop'),
('eye_color', 'green', 'clothing', 'Plum',         '#8E4585', 'Purple tones bring out the gold and green flecks in green eyes'),
('eye_color', 'green', 'clothing', 'Mauve',        '#915F6D', 'A muted pink-purple that softly contrasts with green'),
('eye_color', 'brown', 'clothing', 'Navy',         '#1F2A44', 'Deep blue contrasts with the warmth of brown eyes'),
('eye_color', 'brown', 'clothing', 'Emerald',      '#50C878', 'Rich jewel tones make brown eyes look deeper'),
('eye_color', 'brown', 'clothing', 'Purple',       '#6A0DAD', 'Purple highlights the warm amber in brown eyes'),
('eye_color', 'hazel', 'clothing', 'Olive',        '#708238', 'Olive picks up the green in hazel eyes'),
('eye_color', 'hazel', 'clothing', 'Violet',       '#7F00FF', 'Violet contrasts with the gold in hazel eyes'),
('eye_color', 'hazel', 'clothing', 'Mustard',      '#E1AD01', 'Golden yellow brings out the amber in hazel eyes'),
('eye_color', 'gray',  'clothing', 'Charcoal',     '#36454F', 'Darker grays make gray eyes look brighter'),
('eye_color', 'gray',  'clothing', 'Lavender',     '#B57EDC', 'Soft purple adds warmth next to cool gray eyes'),
('eye_color', 'gray',  'clothing', 'Burgundy',     '#800020', 'A deep warm color that contrasts with cool gray'),

-- ---- Eye color → eyeshadow (shown only if the user wears makeup)
('eye_color', 'blue',  'eyeshadow', 'Copper',      '#B87333', 'Copper is opposite blue on the color wheel and makes blue eyes brighter'),
('eye_color', 'blue',  'eyeshadow', 'Bronze',      '#CD7F32', 'A warm metallic that contrasts with blue'),
('eye_color', 'blue',  'eyeshadow', 'Peach',       '#FFCBA4', 'A soft everyday shade that warms up blue eyes'),
('eye_color', 'green', 'eyeshadow', 'Plum',        '#8E4585', 'Purple is the classic pairing for green eyes'),
('eye_color', 'green', 'eyeshadow', 'Burgundy',    '#800020', 'Red-brown tones make green look more vivid'),
('eye_color', 'green', 'eyeshadow', 'Rose Gold',   '#B76E79', 'A warm shimmer that complements green'),
('eye_color', 'brown', 'eyeshadow', 'Navy',        '#1F2A44', 'Deep blue makes brown eyes look richer'),
('eye_color', 'brown', 'eyeshadow', 'Gold',        '#D4AF37', 'Gold highlights warm tones in brown eyes'),
('eye_color', 'brown', 'eyeshadow', 'Plum',        '#8E4585', 'Works on almost every shade of brown'),
('eye_color', 'hazel', 'eyeshadow', 'Violet',      '#7F00FF', 'Brings out the green in hazel eyes'),
('eye_color', 'hazel', 'eyeshadow', 'Olive',       '#708238', 'Makes hazel eyes look greener'),
('eye_color', 'hazel', 'eyeshadow', 'Bronze',      '#CD7F32', 'Makes hazel eyes look more golden'),
('eye_color', 'gray',  'eyeshadow', 'Charcoal',    '#36454F', 'A smoky look that brightens gray eyes'),
('eye_color', 'gray',  'eyeshadow', 'Silver',      '#C0C0C0', 'Cool metallic that matches gray eyes'),
('eye_color', 'gray',  'eyeshadow', 'Plum',        '#8E4585', 'Adds warmth and contrast'),

-- ---- Hair color → clothing
('hair_color', 'black',  'clothing', 'Cobalt',      '#0047AB', 'Bold jewel tones stand up to dark hair'),
('hair_color', 'black',  'clothing', 'Ruby',        '#9B111E', 'Strong reds look striking with black hair'),
('hair_color', 'black',  'clothing', 'White',       '#FFFFFF', 'Crisp white gives high contrast'),
('hair_color', 'brown',  'clothing', 'Teal',        '#008080', 'Cool teal balances warm brown hair'),
('hair_color', 'brown',  'clothing', 'Olive',       '#708238', 'Earth tones match the warmth of brown hair'),
('hair_color', 'brown',  'clothing', 'Cream',       '#FFFDD0', 'A soft light neutral that brightens brown hair'),
('hair_color', 'blonde', 'clothing', 'Soft Pink',   '#F4C2C2', 'Pastels complement light hair'),
('hair_color', 'blonde', 'clothing', 'Light Blue',  '#ADD8E6', 'Cool light blue looks fresh with blonde hair'),
('hair_color', 'blonde', 'clothing', 'Navy',        '#1F2A44', 'A dark color gives blonde hair contrast'),
('hair_color', 'red',    'clothing', 'Forest Green','#228B22', 'Green is opposite red on the color wheel'),
('hair_color', 'red',    'clothing', 'Teal',        '#008080', 'Blue-greens make red hair look brighter'),
('hair_color', 'red',    'clothing', 'Cream',       '#FFFDD0', 'Soft warm neutrals flatter red hair'),
('hair_color', 'gray',   'clothing', 'Burgundy',    '#800020', 'Rich colors add warmth next to gray hair'),
('hair_color', 'gray',   'clothing', 'Navy',        '#1F2A44', 'A classic pairing with silver and gray hair'),
('hair_color', 'gray',   'clothing', 'Lavender',    '#B57EDC', 'Soft purple flatters cool gray tones'),

-- ---- Skin tone → clothing
('skin_tone', 'fair',   'clothing', 'Navy',        '#1F2A44', 'Deep colors give fair skin contrast'),
('skin_tone', 'fair',   'clothing', 'Emerald',     '#50C878', 'Jewel tones keep fair skin from looking washed out'),
('skin_tone', 'fair',   'clothing', 'Soft Pink',   '#F4C2C2', 'Soft pinks add warmth to fair skin'),
('skin_tone', 'light',  'clothing', 'Lavender',    '#B57EDC', 'Cool pastels flatter light skin'),
('skin_tone', 'light',  'clothing', 'Teal',        '#008080', 'Teal works with both warm and cool undertones'),
('skin_tone', 'light',  'clothing', 'Burgundy',    '#800020', 'A rich deep shade that adds contrast'),
('skin_tone', 'medium', 'clothing', 'Coral',       '#FF7F50', 'Warm brights glow against medium skin'),
('skin_tone', 'medium', 'clothing', 'Teal',        '#008080', 'Blue-greens complement medium skin'),
('skin_tone', 'medium', 'clothing', 'Mustard',     '#E1AD01', 'Golden tones bring out warmth'),
('skin_tone', 'olive',  'clothing', 'Burgundy',    '#800020', 'Deep reds flatter olive undertones'),
('skin_tone', 'olive',  'clothing', 'Rust',        '#B7410E', 'Earthy warm tones match olive skin'),
('skin_tone', 'olive',  'clothing', 'Cream',       '#FFFDD0', 'Off-white looks softer than stark white'),
('skin_tone', 'tan',    'clothing', 'White',       '#FFFFFF', 'Bright white contrasts with tan skin'),
('skin_tone', 'tan',    'clothing', 'Turquoise',   '#40E0D0', 'Bright blue-greens pop against tan skin'),
('skin_tone', 'tan',    'clothing', 'Orange',      '#FF8C00', 'Warm brights glow on tan skin'),
('skin_tone', 'deep',   'clothing', 'Cobalt',      '#0047AB', 'Saturated colors look vibrant on deep skin'),
('skin_tone', 'deep',   'clothing', 'Fuchsia',     '#FF00FF', 'Bold pinks stand out beautifully'),
('skin_tone', 'deep',   'clothing', 'Gold',        '#D4AF37', 'Gold tones highlight warm undertones');
