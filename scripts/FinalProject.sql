CREATE DATABASE IF NOT EXISTS restaurant;
Use restaurant;
CREATE TABLE `Customer` (
  `customer_id` int PRIMARY KEY AUTO_INCREMENT,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `email` varchar(100) UNIQUE NOT NULL,
  `phone` varchar(20),
  `address` varchar(255)
);

CREATE TABLE `FoodCategory` (
  `category_id` int PRIMARY KEY AUTO_INCREMENT,
  `category_name` varchar(50) UNIQUE NOT NULL
);

CREATE TABLE `Restaurant` (
  `restaurant_id` int PRIMARY KEY AUTO_INCREMENT,
  `restaurant_name` varchar(100) NOT NULL,
  `address` varchar(255) NOT NULL,
  `phone` varchar(20),
  `email` varchar(100),
  `description` text,
  `image_url` varchar(255)
);

CREATE TABLE `MenuItem` (
  `menu_item_id` int PRIMARY KEY AUTO_INCREMENT,
  `restaurant_id` int NOT NULL,
  `category_id` int NOT NULL,
  `item_name` varchar(100) NOT NULL,
  `description` text,
  `price` decimal(10,2) NOT NULL,
  `available` boolean NOT NULL DEFAULT true,
  `image_url` varchar(255)
);

CREATE TABLE `Order` (
  `order_id` int PRIMARY KEY AUTO_INCREMENT,
  `customer_id` int NOT NULL,
  `restaurant_id` int NOT NULL,
  `order_date` datetime NOT NULL,
  `status` ENUM ('Pending', 'Confirmed', 'Preparing', 'Ready', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  `total_amount` decimal(10,2) NOT NULL
);

CREATE TABLE `OrderItem` (
  `order_item_id` int PRIMARY KEY AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `menu_item_id` int NOT NULL,
  `quantity` int NOT NULL,
  `unit_price` decimal(10,2) NOT NULL
);

ALTER TABLE `MenuItem` ADD FOREIGN KEY (`category_id`) REFERENCES `FoodCategory` (`category_id`);

ALTER TABLE `MenuItem` ADD FOREIGN KEY (`restaurant_id`) REFERENCES `Restaurant` (`restaurant_id`);

ALTER TABLE `Order` ADD FOREIGN KEY (`customer_id`) REFERENCES `Customer` (`customer_id`);

ALTER TABLE `Order` ADD FOREIGN KEY (`restaurant_id`) REFERENCES `Restaurant` (`restaurant_id`);

ALTER TABLE `OrderItem` ADD FOREIGN KEY (`order_id`) REFERENCES `Order` (`order_id`);

ALTER TABLE `OrderItem` ADD FOREIGN KEY (`menu_item_id`) REFERENCES `MenuItem` (`menu_item_id`);
