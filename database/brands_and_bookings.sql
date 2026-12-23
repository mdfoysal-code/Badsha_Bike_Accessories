-- =====================================================================
-- Badsha Bike Accessories - Brands & Bookings upgrade
-- Database: 2ndhand_motorcycle_showroom
-- Safe to run multiple times (MariaDB 10.4+).
-- =====================================================================

-- 1) Brands table: connects all bikes of the same brand together
CREATE TABLE IF NOT EXISTS brands (
  id INT(11) NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  slug VARCHAR(60) NOT NULL,
  logo_url VARCHAR(255) DEFAULT NULL COMMENT 'e.g. /brands/yamaha.png',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_brands_name (name),
  UNIQUE KEY uq_brands_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 2) Link motorcycles -> brands via brand_id
ALTER TABLE motorcycles
  ADD COLUMN IF NOT EXISTS brand_id INT(11) DEFAULT NULL
    COMMENT 'Foreign key to brands.id'
    AFTER id;

-- Seed brands from existing motorcycles rows
INSERT IGNORE INTO brands (name, slug, logo_url)
SELECT DISTINCT
  TRIM(m.brand) AS name,
  LOWER(REPLACE(TRIM(m.brand), ' ', '-')) AS slug,
  MAX(m.brand_logo) AS logo_url
FROM motorcycles m
WHERE m.brand IS NOT NULL AND TRIM(m.brand) <> ''
GROUP BY TRIM(m.brand);

-- Connect existing motorcycles rows to their brand_id
UPDATE motorcycles m
JOIN brands b ON LOWER(TRIM(m.brand)) = LOWER(TRIM(b.name))
SET m.brand_id = b.id
WHERE m.brand_id IS NULL;

-- 3) Bookings table: stores "Book now" requests from the website
CREATE TABLE IF NOT EXISTS bookings (
  id INT(11) NOT NULL AUTO_INCREMENT,
  motorcycle_id INT(11) DEFAULT NULL,
  model_name VARCHAR(100) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  phone_number VARCHAR(30) NOT NULL,
  email VARCHAR(120) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_bookings_motorcycle (motorcycle_id),
  CONSTRAINT fk_bookings_motorcycle
    FOREIGN KEY (motorcycle_id) REFERENCES motorcycles(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
