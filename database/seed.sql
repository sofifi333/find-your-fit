-- =====================================================================
-- Find Your Fit: sample data for testing
-- Run AFTER schema.sql:  mysql -u root -p < database/seed.sql
-- =====================================================================
USE find_your_fit;

-- Categories the site will offer
INSERT INTO categories (name) VALUES
    ('Tops'), ('Bottoms'), ('Dresses'), ('Outerwear'), ('Shoes'), ('Accessories');

-- Two test users (password hashes are fake placeholders)
INSERT INTO users (username, email, password_hash) VALUES
    ('donny', 'donny@example.com', 'fake_hash_1'),
    ('sofia', 'sofia@example.com', 'fake_hash_2');

-- Donny's wardrobe (user_id 1). category_id matches the order above:
-- 1 Tops, 2 Bottoms, 3 Dresses, 4 Outerwear, 5 Shoes, 6 Accessories
INSERT INTO clothing_items (user_id, category_id, name, color, brand, image_url) VALUES
    (1, 1, 'White t-shirt',       'White', 'Uniqlo',  '/uploads/items/1.jpg'),
    (1, 2, 'Blue jeans',          'Blue',  'Levi''s', '/uploads/items/2.jpg'),
    (1, 4, 'Black denim jacket',  'Black', NULL,      '/uploads/items/3.jpg'),
    (1, 5, 'White sneakers',      'White', 'Nike',    '/uploads/items/4.jpg'),
    (1, 2, 'Khaki chinos',        'Tan',   NULL,      '/uploads/items/5.jpg');

-- Sofia's wardrobe (user_id 2)
INSERT INTO clothing_items (user_id, category_id, name, color, brand, image_url) VALUES
    (2, 3, 'Green sundress',      'Green', NULL,      '/uploads/items/6.jpg'),
    (2, 5, 'Brown sandals',       'Brown', NULL,      '/uploads/items/7.jpg');

-- Outfits
INSERT INTO outfits (user_id, name) VALUES
    (1, 'Casual Friday'),   -- outfit 1
    (1, 'Smart casual'),    -- outfit 2
    (2, 'Summer day');      -- outfit 3

-- Which items are in which outfit
INSERT INTO outfit_items (outfit_id, item_id) VALUES
    (1, 1), (1, 2), (1, 3), (1, 4),   -- Casual Friday: tee, jeans, jacket, sneakers
    (2, 1), (2, 5), (2, 4),           -- Smart casual: tee, chinos, sneakers
    (3, 6), (3, 7);                   -- Summer day: sundress, sandals

-- Times outfits were worn (one without a photo)
INSERT INTO outfit_wears (outfit_id, worn_on, photo_url, notes) VALUES
    (1, '2026-11-06', '/uploads/wears/1.jpg', 'Class presentation'),
    (1, '2026-11-13', NULL,                   NULL),
    (3, '2026-08-20', '/uploads/wears/2.jpg', 'Beach trip');
