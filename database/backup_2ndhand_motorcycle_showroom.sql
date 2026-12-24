
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
DROP TABLE IF EXISTS `bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `bookings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `motorcycle_id` int(11) DEFAULT NULL,
  `model_name` varchar(100) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `customer_name` varchar(100) NOT NULL,
  `phone_number` varchar(30) NOT NULL,
  `email` varchar(120) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_bookings_motorcycle` (`motorcycle_id`),
  CONSTRAINT `fk_bookings_motorcycle` FOREIGN KEY (`motorcycle_id`) REFERENCES `motorcycles` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `bookings` WRITE;
/*!40000 ALTER TABLE `bookings` DISABLE KEYS */;
INSERT INTO `bookings` VALUES (2,1,'Yamaha FZ-X',260000.00,'MAHABUB HASAN','1234123421','mahabub.ms88@gmail.com','2026-12-24 09:36:10');
/*!40000 ALTER TABLE `bookings` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `brands`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `brands` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `slug` varchar(60) NOT NULL,
  `logo_url` varchar(255) DEFAULT NULL COMMENT 'e.g. /brands/yamaha.png',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_brands_name` (`name`),
  UNIQUE KEY `uq_brands_slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `brands` WRITE;
/*!40000 ALTER TABLE `brands` DISABLE KEYS */;
INSERT INTO `brands` VALUES (1,'Suzuki','suzuki','/brands/suzuki.jpg','2026-12-23 19:51:03'),(2,'Yamaha','yamaha','/brands/download.png','2026-12-23 19:51:03'),(3,'Honda','honda','/brands/honda.png','2026-12-24 09:58:15'),(5,'Bajaj','bajaj','/brands/bajaj.png','2026-12-24 09:58:15'),(6,'TVS','tvs','/brands/tvs.png','2026-12-24 09:58:15'),(7,'Hero','hero','/brands/hero.png','2026-12-24 09:58:15'),(8,'Royal Enfield','royal-enfield','/brands/royal-enfield.jpg','2026-12-24 09:58:15'),(9,'Runner','runner','/brands/runner.png','2026-12-24 09:58:15');
/*!40000 ALTER TABLE `brands` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `motorcycles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `motorcycles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `brand_id` int(11) DEFAULT NULL COMMENT 'Foreign key to brands.id',
  `model_name` varchar(100) NOT NULL,
  `brand` varchar(50) NOT NULL,
  `brand_logo` varchar(255) DEFAULT NULL COMMENT 'Brand logo path used as post DP, e.g. /brands/yamaha.png',
  `price` decimal(10,2) NOT NULL,
  `engine_capacity` int(11) DEFAULT NULL COMMENT 'in CC',
  `stock_quantity` int(11) DEFAULT 0,
  `status` enum('Available','Not in Stock') NOT NULL DEFAULT 'Available' COMMENT 'Shown as Status on the post',
  `description` text DEFAULT NULL COMMENT 'Free-text caption shown under the post',
  `specifications` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`specifications`)),
  `image_url` varchar(255) DEFAULT NULL,
  `images` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'JSON array of photo paths, e.g. ["/bikes/a.jpg","/bikes/b.jpg"]' CHECK (`images` is null or json_valid(`images`)),
  `videos` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'JSON array of video paths, e.g. ["/bikes/a.mp4"]' CHECK (`videos` is null or json_valid(`videos`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_motorcycles_brand` (`brand_id`),
  CONSTRAINT `fk_motorcycles_brand` FOREIGN KEY (`brand_id`) REFERENCES `brands` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `motorcycles` WRITE;
/*!40000 ALTER TABLE `motorcycles` DISABLE KEYS */;
INSERT INTO `motorcycles` VALUES (1,2,'Yamaha FZ-X ','Yamaha','/brands/download.png',260000.00,149,2,'Available',NULL,'{\"year\":\"2023\",\"mileage\":\"12,400 km\",\"brakes\":\"Dual Disc ABS\",\"papers\":\"Smart Card Up to Date\",\"note\":\"Fresh showroom condition\"}','/bikes/911290933_1556781953142003_603759325962743577_n.jpg','[\"/bikes/911290933_1556781953142003_603759325962743577_n.jpg\",\"/bikes/fzx-1.jpg\",\"/bikes/fzx-2.jpg\",\"/bikes/fzx-3.jpg\",\"/bikes/fzx-4.jpg\",\"/bikes/fzx-5.jpg\",\"/bikes/fzx-6.jpg\"]',NULL,'2026-12-23 16:22:13','2026-12-24 09:40:10'),(2,1,'Gixxer SF 155','Suzuki','/brands/suzuki.jpg',215000.00,155,0,'Not in Stock',NULL,'{\"year\":\"2022\",\"mileage\":\"18,200 km\",\"brakes\":\"Single Channel ABS\",\"papers\":\"Tax Token Updated\",\"note\":\"Single owner, smooth FI engine\"}','/bikes/cruiser-200.jpg','[\"/bikes/cruiser-200.jpg\",\"/bikes/street-160.jpg\"]',NULL,'2026-12-23 16:22:13','2026-12-24 09:58:15'),(4,3,'Honda CB Hornet 160R','Honda','/brands/honda.png',175000.00,162,1,'Available',NULL,NULL,'/brands/honda.png','[\"/brands/honda.png\"]',NULL,'2026-12-24 09:58:15','2026-12-24 09:58:15'),(5,5,'Bajaj Pulsar N160','Bajaj','/brands/bajaj.png',215000.00,164,1,'Available',NULL,NULL,'/brands/bajaj.png','[\"/brands/bajaj.png\"]',NULL,'2026-12-24 09:58:15','2026-12-24 09:58:15'),(6,6,'TVS Raider 125 (2023 Model)','TVS','/brands/tvs.png',128000.00,125,1,'Available','- স্মার্ট কার্ড ও ডিজিটাল প্লেট OK\n- ১০ বছর মেয়াদী ট্যাক্স টোকেন\n- চাহিদা: ১,২৮,০০০/- টাকা','{\"model_year\":\"2023\",\"documents\":\"স্মার্ট কার্ড ও ডিজিটাল প্লেট OK\",\"tax_token\":\"১০ বছর মেয়াদী ট্যাক্স টোকেন\"}','/bikes/tvs-raider-1.jpg','[\"/bikes/tvs-raider-1.jpg\",\"/bikes/tvs-raider-2.jpg\",\"/bikes/tvs-raider-3.jpg\",\"/bikes/tvs-raider-4.jpg\",\"/bikes/tvs-raider-5.jpg\",\"/bikes/tvs-raider-6.jpg\",\"/bikes/tvs-raider-7.jpg\",\"/bikes/tvs-raider-8.jpg\"]',NULL,'2026-12-24 09:58:15','2026-12-24 10:04:21'),(7,7,'Hero Hunk 150R','Hero','/brands/hero.png',165000.00,149,1,'Available',NULL,NULL,'/brands/hero.png','[\"/brands/hero.png\"]',NULL,'2026-12-24 09:58:15','2026-12-24 09:58:15'),(8,8,'Royal Enfield Classic 350','Royal Enfield','/brands/royal-enfield.jpg',520000.00,349,1,'Available',NULL,NULL,'/brands/royal-enfield.jpg','[\"/brands/royal-enfield.jpg\"]',NULL,'2026-12-24 09:58:15','2026-12-24 09:58:15'),(9,9,'Runner Bullet 100','Runner','/brands/runner.png',75000.00,100,1,'Available',NULL,NULL,'/brands/runner.png','[\"/brands/runner.png\"]',NULL,'2026-12-24 09:58:15','2026-12-24 09:58:15');
/*!40000 ALTER TABLE `motorcycles` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

