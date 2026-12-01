# Bon Manje Kreyol

A food-ordering web app for Haitian restaurants, built with Next.js and MySQL.

## Quick Start

**Before you start:** install [MySQL Server](https://dev.mysql.com/downloads/) 8.0 or newer and make sure it is running.

**1. Run the setup file for your computer** (from the project folder):

| Computer | What to run |
|---|---|
| Windows | Double-click **`setup.bat`** |
| Mac | Open Terminal in the project folder and run **`bash setup.sh`** |

**2. Answer the MySQL questions.** Enter your MySQL user name and password. Press Enter to keep a default (`localhost`, `root`, `restaurant`).

**3. Wait for the browser to open.** If Node.js is missing, the script offers to install it (with winget on Windows, Homebrew on Mac). Then it:
1. installs the libraries;
2. creates the database and loads the sample data;
3. starts the app and opens it at <http://localhost:3000>.

Press **Ctrl+C** in the terminal to stop the app. To start it again later, run the same file.

**4. Log in:**

| Role | Email | Password |
|---|---|---|
| Customer | `guest@gmail.com` (the customer with the most data: 6 orders) | `password123` |
| Admin | `brandon@gmail.com` | `password123` |

Every customer in the sample data uses the password `password123`.

## 1. Project Overview

Customers browse Haitian restaurants, add dishes to a cart, place orders, and view their order history. Admins manage restaurants, menu items, and food categories.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| App | Next.js 16 and React 19, written in TypeScript |
| Database | MySQL 8+ through `mysql2` with parameterized SQL (no ORM) |
| Login | `bcryptjs` password hashing; `jose` JWT in an httpOnly cookie |
| UI | Tailwind CSS 4; Zustand cart saved in the browser |

## 3. Project Structure

```
app/customer/     Customer pages: login, restaurants, menu, cart, orders
app/admin/        Admin pages: login, restaurants, menu items, categories
app/api/auth/     Login and logout endpoints
components/       Shared UI (navigation bar, form dialog, delete button)
lib/              Database connection, login tokens, cart validation, checkout
scripts/          schema.sql, seed data (data/*.csv), setup script
docs/erd.png      Entity Relationship Diagram
screenshots/      Screenshots used below
setup.bat         Windows setup and launch
setup.sh          Mac setup and launch
```

## 4. Prerequisites

- **MySQL Server 8.0+**, running on port 3306.
- **Node.js 20.9+**. The setup files offer to install it if it is missing.
- An internet connection for the first install.

## 5. Configuration

The setup file creates **`.env.local`** for you. To create it by hand:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=restaurant
JWT_SECRET=any_long_random_string
```

Write a `$` sign in a value as `\$`. `.env.local` is not uploaded to GitHub.

## 6. Database Setup

The setup file does this automatically. It creates the database, runs [`scripts/schema.sql`](scripts/schema.sql), and loads the sample data from [`scripts/data/`](scripts/data/). The sample data has 7 restaurants, 17 menu items, 22 customers, 1 admin, and 22 orders.

- **Database only:** run `node scripts/setup.mjs --db-only`.
- **By hand**, in Command Prompt or Mac Terminal:
  ```bash
  mysql -u root -p -e "CREATE DATABASE restaurant"
  mysql -u root -p restaurant < scripts/schema.sql
  ```

The sample data is only loaded into an empty database. Nothing is ever deleted.

## 7. Run Instructions

- **Easiest:** run `setup.bat` (Windows) or `bash setup.sh` (Mac), as in Quick Start.
- **Manual:** run `npm install`, then `npm run dev`, and open <http://localhost:3000>.

## 8. ERD and Schema Discussion

![Entity Relationship Diagram](docs/erd.png)

- **Tables:** `customer`, `admin`, `restaurant`, `food_category`, `menu_item`, `order`, `order_item`.
- **Relationships:**
  - A restaurant has many menu items and many orders.
  - A customer has many orders.
  - An order has many `order_item` lines, and each line points to one menu item. This is how the many-to-many link between orders and menu items is stored.
  - A menu item can have one category; the category is optional.
- **Constraints:**
  - UNIQUE emails and category names.
  - Order status is an ENUM (`Pending` … `Cancelled`).
  - Money columns are `DECIMAL(10,2)`.
  - CHECK rules stop negative prices and totals, and quantities below 1.
- **Deletes:**
  - Deleting a restaurant also deletes its menu items and orders.
  - Deleting a menu item also deletes its order lines.
  - A customer with orders cannot be deleted.
  - A category in use cannot be deleted directly; the admin screen removes it from its menu items first.
- **Prices at checkout:** `order_item.unit_price` keeps the price that was paid, so later menu price changes do not alter old orders.

## 9. CRUD Guide

Admin pages require logging in as the admin (see Quick Start).

| Action | Restaurant | Menu Item |
|---|---|---|
| Create | `/admin/restaurants`, **Add** button | `/admin/restaurants/[id]/edit`, **Add Menu Item** button |
| Read | `/admin/restaurants` table; customers see `/customer/restaurants` | Restaurant edit page; customers see `/customer/restaurants/[id]` |
| Update | `/admin/restaurants/[id]/edit`, **Edit** button | **Edit** on a menu item card |
| Delete | **Delete**, then **Yes, Delete** in the confirmation | **Delete** on a menu item card |

The code is in `app/admin/restaurants/actions.ts`. Food categories have the same four actions at `/admin/categories`.

## 10. JOIN Report

![JOIN report: customer orders](screenshots/16-join-report.png)

**Customer Order Report.** It joins `customer`, `order`, `order_item`, and `menu_item`, and shows one row per order line: the customer, the order number, date, and total, the item, the quantity, and the unit price. The query also calculates `line_total` (quantity × unit price).

It shows:
- what each customer ordered and when;
- that the lines of an order add up to its total, for example order #6: 4.49 + 8.98 + 11.97 = 25.44;
- the price paid at the time of purchase, for example Poul Fri cost 13.99 in early orders and 14.50 later.

## 11. Screenshots

| | |
|---|---|
| **1. Home page**<br>![Home](screenshots/01-home.png) | **2. Customer registration**<br>![Register](screenshots/02-customer-register.png) |
| **3. Wrong password rejected**<br>![Login error](screenshots/03-login-validation.png) | **4. Restaurant list**<br>![Restaurants](screenshots/04-customer-restaurants.png) |
| **5. Restaurant menu**<br>![Menu](screenshots/05-restaurant-menu.png) | **6. Cart**<br>![Cart](screenshots/06-cart.png) |
| **7. Order history**<br>![Orders](screenshots/07-order-history.png) | **8. Order details (JOIN)**<br>![Order details](screenshots/08-order-details-join.png) |
| **9. Admin: restaurants**<br>![Admin restaurants](screenshots/09-admin-restaurants.png) | **10. Admin: add restaurant**<br>![Add restaurant](screenshots/10-admin-create-restaurant.png) |
| **11. Admin: menu items**<br>![Menu items](screenshots/11-admin-menu-items.png) | **12. Admin: edit restaurant**<br>![Edit restaurant](screenshots/12-admin-update-restaurant.png) |
| **13. Admin: add menu item**<br>![Add menu item](screenshots/13-admin-create-menu-item.png) | **14. Admin: delete confirmation**<br>![Delete](screenshots/14-admin-delete-restaurant.png) |
| **15. Admin: categories**<br>![Categories](screenshots/15-admin-categories.png) | **16. JOIN report in MySQL Workbench**<br>![JOIN report](screenshots/16-join-report.png) |

