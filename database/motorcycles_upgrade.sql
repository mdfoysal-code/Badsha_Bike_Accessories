-- =====================================================================
-- Badsha Bike Accessories - motorcycles table upgrade
-- Database: 2ndhand_motorcycle_showroom
--
-- Each row in `motorcycles` = one Instagram-style bike post.
-- Safe to run more than once (uses ADD COLUMN IF NOT EXISTS, MariaDB 10.4+).
-- =====================================================================

ALTER TABLE motorcycles
  ADD COLUMN IF NOT EXISTS brand_logo VARCHAR(255) NULL
    COMMENT 'Brand logo path used as post DP, e.g. /brands/yamaha.png'
    AFTER brand,
  ADD COLUMN IF NOT EXISTS status ENUM('Available', 'Not in Stock') NOT NULL DEFAULT 'Available'
    COMMENT 'Shown as Status on the post'
    AFTER stock_quantity,
  ADD COLUMN IF NOT EXISTS description TEXT NULL
    COMMENT 'Free-text caption shown under the post'
    AFTER status,
  ADD COLUMN IF NOT EXISTS images LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL
    COMMENT 'JSON array of photo paths, e.g. ["/bikes/a.jpg","/bikes/b.jpg"]'
    CHECK (images IS NULL OR json_valid(images))
    AFTER image_url,
  ADD COLUMN IF NOT EXISTS videos LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL
    COMMENT 'JSON array of video paths, e.g. ["/bikes/a.mp4"]'
    CHECK (videos IS NULL OR json_valid(videos))
    AFTER images,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    AFTER created_at;

-- ---------------------------------------------------------------------
-- Example: create a new bike post (run in phpMyAdmin > SQL)
-- Put files in the project's public folder first:
--   photos/videos -> public/bikes/     logos -> public/brands/
-- ---------------------------------------------------------------------
-- INSERT INTO motorcycles
--   (model_name, brand, brand_logo, price, engine_capacity, stock_quantity,
--    status, description, specifications, image_url, images, videos)
-- VALUES
--   ('R15 V4', 'Yamaha', '/brands/yamaha.png', 545000, 155, 1,
--    'Available', 'Single owner, fresh condition.',
--    '{"year":"2023","mileage":"8,000 km","color":"Racing Blue"}',
--    '/bikes/r15-1.jpg',
--    '["/bikes/r15-1.jpg","/bikes/r15-2.jpg","/bikes/r15-3.jpg"]',
--    '["/bikes/r15-walkaround.mp4"]');
