-- =====================================================================
-- Find Your Fit: database schema (MySQL 8)
--
-- Users photograph the clothes in their wardrobe, combine those items
-- into outfits, compare outfits side by side, save their favorite looks,
-- and get color theory suggestions based on their profile.
--
-- Run with:  mysql -h 127.0.0.1 -u root -p < database/schema.sql
-- WARNING: this deletes and recreates the whole database (all data is lost).
-- =====================================================================

DROP DATABASE IF EXISTS find_your_fit;
CREATE DATABASE find_your_fit;
USE find_your_fit;

-- ---------------------------------------------------------------------
-- users: one row per account, plus the profile used by color theory
-- ---------------------------------------------------------------------
CREATE TABLE users (
    user_id       INT AUTO_INCREMENT PRIMARY KEY,   -- unique ID, MySQL fills it in
    username      VARCHAR(50)  NOT NULL UNIQUE,     -- UNIQUE = no two users share one
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,            -- bcrypt hash, never the real password

    -- Profile (Phase 2: color theory). All optional until the user fills them in.
    -- The allowed values for the three colors come from color_suggestions below.
    eye_color     VARCHAR(30),                      -- e.g. 'green'
    hair_color    VARCHAR(30),                      -- e.g. 'brown'
    skin_tone     VARCHAR(30),                      -- e.g. 'medium'
    gender        VARCHAR(30),                      -- free text
    makeup_user   ENUM('yes', 'no', 'other'),       -- "yes" unlocks eyeshadow suggestions
    makeup_other  VARCHAR(100),                     -- explanation when makeup_user = 'other'

    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- categories: a fixed list of clothing types (Tops, Shoes, ...)
-- Kept in its own table so the list is consistent and easy to filter by.
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(50) NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- clothing_items: each photographed piece of clothing ("My Wardrobe")
-- Images are NOT stored in the database. The image file is saved on the
-- server and we store its path/URL here.
-- ---------------------------------------------------------------------
CREATE TABLE clothing_items (
    item_id     INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NOT NULL,                  -- who owns this item
    category_id INT NOT NULL,                  -- what kind of item it is
    name        VARCHAR(100) NOT NULL,         -- e.g. "Black denim jacket"
    color       VARCHAR(30),                   -- optional
    brand       VARCHAR(50),                   -- optional
    image_url   VARCHAR(500) NOT NULL,         -- photo of the item
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- A FOREIGN KEY means "this value must match a row in another table".
    -- ON DELETE CASCADE: if the user is deleted, their items are deleted too.
    FOREIGN KEY (user_id)     REFERENCES users(user_id) ON DELETE CASCADE,
    -- ON DELETE RESTRICT: you can't delete a category that items still use.
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- outfits: a named combination of items made by a user
-- ---------------------------------------------------------------------
CREATE TABLE outfits (
    outfit_id    INT AUTO_INCREMENT PRIMARY KEY,
    user_id      INT NOT NULL,
    name         VARCHAR(100) NOT NULL,        -- e.g. "Friday night"
    -- How the outfit is shown: on a standard body figure, or the item
    -- photos stacked on top of each other.
    display_mode ENUM('figure', 'stack') NOT NULL DEFAULT 'stack',
    photo_url    VARCHAR(500),                 -- optional photo of the user wearing it
    is_saved     BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE = one of the user's "Saved Looks"
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- outfit_items: links outfits to the items in them (a "junction table")
-- One outfit has many items, and one item can be in many outfits
-- (a many-to-many relationship), so each pairing gets its own row.
-- ---------------------------------------------------------------------
CREATE TABLE outfit_items (
    outfit_id INT NOT NULL,
    item_id   INT NOT NULL,
    layer     INT NOT NULL DEFAULT 0,          -- drawing order: 0 = bottom, higher = on top

    -- The pair together is the primary key, so the same item
    -- can't be added to the same outfit twice.
    PRIMARY KEY (outfit_id, item_id),

    FOREIGN KEY (outfit_id) REFERENCES outfits(outfit_id)       ON DELETE CASCADE,
    FOREIGN KEY (item_id)   REFERENCES clothing_items(item_id)  ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- outfit_wears: each time the user wore an outfit
-- photo_url is optional: it's the picture of the user wearing it.
-- ---------------------------------------------------------------------
CREATE TABLE outfit_wears (
    wear_id   INT AUTO_INCREMENT PRIMARY KEY,
    outfit_id INT NOT NULL,
    worn_on   DATE NOT NULL,
    photo_url VARCHAR(500),                    -- NULL if no picture was taken
    notes     VARCHAR(255),                    -- e.g. "Sam's birthday dinner"

    FOREIGN KEY (outfit_id) REFERENCES outfits(outfit_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- color_suggestions: hardcoded color theory advice, the same for all users
-- (Phase 2). Each row says: "people whose <trait> is <trait_value>
-- look good in <color_name>", either for clothing or for eyeshadow.
-- The color theory page matches these rows against the user's profile.
-- ---------------------------------------------------------------------
CREATE TABLE color_suggestions (
    suggestion_id INT AUTO_INCREMENT PRIMARY KEY,
    trait         ENUM('eye_color', 'hair_color', 'skin_tone') NOT NULL,
    trait_value   VARCHAR(30)  NOT NULL,       -- e.g. 'green'
    kind          ENUM('clothing', 'eyeshadow') NOT NULL,
    color_name    VARCHAR(50)  NOT NULL,       -- e.g. 'Burgundy'
    hex           CHAR(7)      NOT NULL,       -- e.g. '#800020', for a color swatch
    image_url     VARCHAR(500),                -- optional stock photo, e.g. '/stock/burgundy-sweater.jpg'
    reason        VARCHAR(255),                -- short explanation shown to the user

    -- Look-ups always filter by trait + value, so index them together
    INDEX idx_trait (trait, trait_value)
);
