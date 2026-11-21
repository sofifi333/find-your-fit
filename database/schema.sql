-- =====================================================================
-- Find Your Fit: database schema (MySQL 8)
--
-- Users photograph the clothes in their wardrobe, combine those items
-- into outfits, and log each time they wear an outfit (optionally with
-- a photo of themselves wearing it).
--
-- Run with:  mysql -u root -p < database/schema.sql
-- =====================================================================

-- Start fresh every time this file runs (handy while developing).
DROP DATABASE IF EXISTS find_your_fit;
CREATE DATABASE find_your_fit;
USE find_your_fit;

-- ---------------------------------------------------------------------
-- users: one row per account
-- ---------------------------------------------------------------------
CREATE TABLE users (
    user_id       INT AUTO_INCREMENT PRIMARY KEY,   -- unique ID, MySQL fills it in
    username      VARCHAR(50)  NOT NULL UNIQUE,     -- UNIQUE = no two users share one
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,            -- never store the real password, only a hash (e.g. bcrypt)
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
-- clothing_items: each photographed piece of clothing
-- Images are NOT stored in the database. The image file is saved on the
-- server (or a storage service) and we store its path/URL here.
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
    outfit_id  INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT NOT NULL,
    name       VARCHAR(100) NOT NULL,          -- e.g. "Friday night"
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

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
