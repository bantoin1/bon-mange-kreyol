-- Database schema used by the app (table and column names match the queries in app/ and lib/).
-- scripts/setup.mjs runs this file. Every statement is CREATE TABLE IF NOT EXISTS,
-- so running it again never changes or deletes existing tables or data.

CREATE TABLE IF NOT EXISTS `customer` (
  `customer_id` int PRIMARY KEY AUTO_INCREMENT,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `email` varchar(100) UNIQUE NOT NULL,
  `phone` varchar(20),
  `address` varchar(255),
  `password` varchar(255)
);

CREATE TABLE IF NOT EXISTS `admin` (
  `admin_id` int PRIMARY KEY AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) UNIQUE NOT NULL,
  `password` varchar(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS `food_category` (
  `category_id` int PRIMARY KEY AUTO_INCREMENT,
  `category_name` varchar(50) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS `restaurant` (
  `restaurant_id` int PRIMARY KEY AUTO_INCREMENT,
  `restaurant_name` varchar(100) NOT NULL,
  `address` varchar(255) NOT NULL,
  `phone` varchar(20),
  `email` varchar(100),
  `description` text,
  `image_url` varchar(255)
);

CREATE TABLE IF NOT EXISTS `menu_item` (
  `menu_item_id` int PRIMARY KEY AUTO_INCREMENT,
  `restaurant_id` int NOT NULL,
  `category_id` int,
  `item_name` varchar(100) NOT NULL,
  `description` text,
  `price` decimal(10,2) NOT NULL,
  `available` boolean NOT NULL DEFAULT true,
  `image_url` varchar(255),
  CONSTRAINT `chk_menu_price` CHECK (`price` >= 0),
  FOREIGN KEY (`restaurant_id`) REFERENCES `restaurant` (`restaurant_id`) ON DELETE CASCADE,
  FOREIGN KEY (`category_id`) REFERENCES `food_category` (`category_id`)
);

CREATE TABLE IF NOT EXISTS `order` (
  `order_id` int PRIMARY KEY AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `restaurant_id` int NOT NULL,
  `order_date` datetime NOT NULL,
  `status` ENUM ('Pending', 'Confirmed', 'Preparing', 'Ready', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  `total_amount` decimal(10,2) NOT NULL,
  CONSTRAINT `chk_order_total` CHECK (`total_amount` >= 0),
  FOREIGN KEY (`customer_id`) REFERENCES `customer` (`customer_id`),
  FOREIGN KEY (`restaurant_id`) REFERENCES `restaurant` (`restaurant_id`) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `order_item` (
  `order_item_id` int PRIMARY KEY AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `menu_item_id` int NOT NULL,
  `quantity` int NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  CONSTRAINT `chk_order_item_quantity` CHECK (`quantity` > 0),
  CONSTRAINT `chk_order_item_unit_price` CHECK (`unit_price` >= 0),
  FOREIGN KEY (`order_id`) REFERENCES `order` (`order_id`),
  FOREIGN KEY (`menu_item_id`) REFERENCES `menu_item` (`menu_item_id`) ON DELETE CASCADE
);
