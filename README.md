# Bon Manje Kreyol

A full-stack food-ordering web application for Haitian restaurants, built with Next.js and MySQL.

## 1. Project Overview

**Purpose.** Bon Manje Kreyol ("good Creole food") lets people order Haitian food online from local restaurants, and gives restaurant staff a simple back office to manage what they sell.

**Intended users.**

| User | What they do |
|---|---|
| **Customer** | Creates an account, browses restaurants and menus, adds dishes to a cart, places orders, and reviews past orders. |
| **Admin** | Manages restaurants, menu items, and food categories. |

**Main features.**

- Customer registration and login (passwords hashed with bcrypt, sessions kept in a signed, httpOnly JWT cookie).
- Restaurant list and restaurant menus with prices, descriptions, images, and an "Out of Stock" state.
- Shopping cart that survives page reloads, with quantity controls and a running total.
- Checkout that re-reads prices and availability from the database, rejects carts that mix restaurants, and saves the order and its lines.
- Order history and an order details report built with a three-table JOIN.
- Admin CRUD for restaurants, menu items, and food categories, using modal forms and delete confirmations.
- Light, dark, and system themes based on the colors of the Haitian flag.
- One-step setup script for Windows and macOS that installs everything, prepares the database, and opens the app.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Languages | TypeScript 5 (application), SQL (MySQL schema and queries), JavaScript (setup and test scripts) |
| Framework | Next.js 16.4 (App Router: Server Components, Server Actions, Route Handlers) with React 19.3 |
| Database | MySQL Server (8.0 or newer) |
| MySQL connector | [`mysql2`](https://github.com/sidorares/node-mysql2) 3.x, using its promise API with a connection pool and parameterized queries (`?` placeholders). **No ORM**: all SQL is written by hand. |
| Authentication | `bcryptjs` (password hashing), `jose` (JWT signing and verification) |
| Client state | Zustand (cart store, persisted to `localStorage`) |
| Styling | Tailwind CSS 4, `next-themes`, `lucide-react` icons |
| Tooling | npm, ESLint, Turbopack (Next.js dev bundler) |

## 3. Project Structure

```
bon-mange-kreyol/
├── app/                          Next.js App Router: every folder is a URL route
│   ├── layout.tsx                Root layout: fonts, theme provider, navigation bar
│   ├── page.tsx                  Home page: choose Customer or Admin login
│   ├── globals.css               Tailwind setup and light/dark color tokens
│   ├── settings/                 Theme picker (Light / Dark / System)
│   ├── api/auth/login/           POST: customer login, sets the JWT cookie
│   ├── api/auth/logout/          POST: logs out customers and admins
│   ├── customer/
│   │   ├── register/, login/     Customer sign-up and login
│   │   ├── restaurants/          Restaurant list
│   │   ├── restaurants/[id]/     Restaurant menu with "Add to cart"
│   │   ├── cart/                 Cart page, checkout Server Action, cart store
│   │   ├── orders/               Order history
│   │   └── orders/[id]/          Order details (three-table JOIN)
│   └── admin/
│       ├── actions.ts            Admin register and login
│       ├── register/, login/     Admin sign-up and login
│       ├── restaurants/          Restaurant table; create and delete restaurants
│       ├── restaurants/[id]/edit Edit a restaurant; create, update, delete its menu items
│       └── categories/           Food category CRUD
├── components/                   Shared UI: navigation bar, form dialog, delete button, cart link
├── lib/
│   ├── db.ts                     MySQL connection pool (mysql2)
│   ├── auth.ts                   JWT creation/verification and cookie helpers
│   ├── validation.ts             Cart validation used at checkout
│   └── repositories/             Customer lookup and order creation (checkout logic)
├── scripts/
│   ├── schema.sql                Database schema used by the app
│   ├── data/*.csv                Seed data (sample restaurants, menus, customers, orders)
│   ├── setup.mjs                 Setup script: libraries, .env.local, database, launch
│   ├── test-constraints.mjs      Automated integrity and validation tests
│   ├── hash-password.mjs         Helper: print the bcrypt hash of a password
│   ├── check-password.mjs        Helper: check a password against a hash
│   ├── FinalProject.sql          Original schema draft (superseded by schema.sql)
│   └── databasesetup.ipynb       Original Python import notebook (superseded by setup.mjs)
├── docs/erd.png                  Entity Relationship Diagram (dbdiagram.io)
├── screenshots/                  Screenshots used in section 11
├── public/                       Static files (logos)
├── setup.bat                     One-step setup and launch for Windows
├── setup.sh                      One-step setup and launch for macOS
├── next.config.ts                Next.js configuration
└── package.json                  Dependencies and npm scripts
```

## 4. Prerequisites

| Software | Version | Notes |
|---|---|---|
| Node.js | 20.9 or newer (tested with 26.13.0) | Includes npm (tested with 11.20.0). If it is missing, `setup.bat` installs it with winget and `setup.sh` installs it with Homebrew. Download: <https://nodejs.org> |
| MySQL Server | 8.0 or newer (tested with MySQL Server 26.7.0) | Must be installed and running on the default port 3306. Windows: [MySQL Installer](https://dev.mysql.com/downloads/installer/). macOS: `brew install mysql && brew services start mysql` |
| Web browser | Any current version | Chrome, Edge, Firefox, or Safari |
| Internet connection | Needed for the first install | npm downloads the libraries listed in `package.json` |

Supported operating systems: Windows 10/11 and macOS. Linux also works with `setup.sh`.

## 5. Configuration

The app reads its settings from a file named **`.env.local`** in the project folder. The setup script creates it for you: it asks for the MySQL details and generates `JWT_SECRET`. To create it by hand, use this template:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=restaurant
JWT_SECRET=paste_a_long_random_string_here
```

| Variable | Required | Description |
|---|---|---|
| `DB_HOST` | Yes | MySQL server host name, for example `localhost`. The app connects on port 3306. |
| `DB_USER` | Yes | MySQL user name. It needs rights to create the database and tables the first time. |
| `DB_PASSWORD` | Yes | Password of that MySQL user (can be empty if the user has none). |
| `DB_NAME` | Yes | Database name. The default is `restaurant`. |
| `JWT_SECRET` | Yes | Secret key used to sign customer login tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |

If a value contains a `$` sign, write it as `\$`, because Next.js treats `$NAME` as a reference to another variable. `.env.local` holds passwords, so it is excluded from Git by `.gitignore`.

## 6. Database Setup

The schema is in [`scripts/schema.sql`](scripts/schema.sql) and the seed data is in [`scripts/data/`](scripts/data/). Make sure MySQL is running first.

### Option A: automatic (recommended)

Run these commands from the project folder:

```bash
npm install
node scripts/setup.mjs --db-only
```

The script:

1. creates `.env.local` if it is missing (see section 5);
2. connects to MySQL and creates the database `DB_NAME` if it does not exist;
3. runs `scripts/schema.sql` if any of the 7 tables are missing;
4. if the database is empty, loads the CSV seed data in foreign-key order (`food_category`, `restaurant`, `menu_item`, `customer`, `admin`, `order`, `order_item`) inside a single transaction.

It never drops or overwrites anything, so it is safe to run again. The full setup in section 7 runs these same steps automatically.

### Option B: create the schema manually with the MySQL client

Run these from the project folder in **Command Prompt** (Windows) or **Terminal** (macOS). Windows PowerShell does not support the `<` redirection.

```bash
mysql -u root -p -e "CREATE DATABASE restaurant"
mysql -u root -p restaurant < scripts/schema.sql
```

Then load the seed data:

```bash
node scripts/setup.mjs --db-only
```

The script sees that the tables exist but are empty, and only loads the data.

### Seed data

The files in `scripts/data/` are an export of the development database.

| Table | Rows | Contents |
|---|---|---|
| `food_category` | 6 | Seafood, Sides, Food, Drinks, Desserts, Drinks 2 |
| `restaurant` | 7 | Restaurants with addresses, contact details, descriptions, and image links |
| `menu_item` | 17 | Dishes with prices, descriptions, availability, and image links (7 have no category) |
| `customer` | 22 | Customers with contact details and a password |
| `admin` | 1 | One admin account |
| `order` | 22 | Past orders with statuses |
| `order_item` | 50 | The lines of those orders |

**Demo logins.** Every seed customer and the seed admin have the password **`password123`**. The CSV files store it as a bcrypt hash, the same way the app saves passwords.

| Area | Email | Password |
|---|---|---|
| Customer (`/customer/login`) | `marie.pierre@example.com`, or any email in [`Customer.csv`](scripts/data/Customer.csv) | `password123` |
| Admin (`/admin/login`) | `brandon@gmail.com` | `password123` |

You can also register new accounts at `/customer/register` and `/admin/register`.

## 7. Run Instructions

### Option A: one-step setup and launch

| System | Command |
|---|---|
| Windows | Double-click **`setup.bat`**, or run `setup.bat` in a terminal opened in the project folder. |
| macOS | Open Terminal in the project folder and run `bash setup.sh`. |

The script checks for Node.js, installs the libraries (`npm ci`), creates `.env.local`, prepares the database (section 6), starts the app, and opens it in your default browser. It uses <http://localhost:3000>, or the next free port if 3000 is busy. Press **Ctrl+C** to stop the app.

Optional flags: `--db-only` (prepare the database and stop), `--skip-db`, `--no-open`, `--port 4000`. For example: `setup.bat --port 4000` or `bash setup.sh --port 4000`.

### Option B: manual

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. This assumes `.env.local` exists (section 5) and the database is ready (section 6).

### First use

1. On the home page choose **Log in Customer** and use a demo login from section 6 (for example `marie.pierre@example.com` / `password123`), or choose **Register** to create a new account.
2. For the admin area, go back to the home page, choose **Log in Admin** and log in with `brandon@gmail.com` / `password123`, or register a new admin account.

## 8. ERD and Schema Discussion

![Entity Relationship Diagram](docs/erd.png)

The diagram was made with dbdiagram.io. It shows the tables, columns, keys, and relationships; the CHECK constraints and cascade rules are listed in the tables below.

### Entities

| Table | Represents | Primary key | Other keys |
|---|---|---|---|
| `customer` | A person who orders food; `password` holds a bcrypt hash | `customer_id` | `email` UNIQUE |
| `admin` | A back-office user (used only for admin login) | `admin_id` | `email` UNIQUE |
| `restaurant` | A restaurant with address, contact details, description, image | `restaurant_id` | |
| `food_category` | A menu category such as Fritay or Desserts | `category_id` | `category_name` UNIQUE |
| `menu_item` | A dish sold by one restaurant, with price and availability | `menu_item_id` | FK `restaurant_id`, FK `category_id` (nullable) |
| `order` | One checkout by a customer at one restaurant | `order_id` | FK `customer_id`, FK `restaurant_id` |
| `order_item` | One line of an order: a menu item, quantity, and price paid | `order_item_id` | FK `order_id`, FK `menu_item_id` |

All primary keys are `INT AUTO_INCREMENT` surrogate keys. `order` is a reserved word in SQL, so queries write it as `` `order` ``.

### Relationships

| Relationship | Cardinality | Meaning |
|---|---|---|
| `restaurant` → `menu_item` | 1 to 0..N | A restaurant sells many dishes; every dish belongs to exactly one restaurant. |
| `food_category` → `menu_item` | 0..1 to 0..N | A dish may have one category (the FK is nullable). |
| `customer` → `order` | 1 to 0..N | A customer can place many orders; every order belongs to one customer. |
| `restaurant` → `order` | 1 to 0..N | Every order is placed at one restaurant. Checkout rejects carts that mix restaurants. |
| `order` → `order_item` | 1 to 0..N | An order is made of lines. |
| `menu_item` → `order_item` | 1 to 0..N | Each line refers to the dish that was ordered. |

`order` and `order_item` together resolve the many-to-many relationship between orders and menu items. `order_item.unit_price` stores the price at the time of purchase, so later price changes do not alter it.

### Checks and domain constraints

- **NOT NULL** on required fields, for example names, addresses, prices, quantities, and order dates.
- **UNIQUE** on `customer.email`, `admin.email`, and `food_category.category_name`.
- **ENUM** on `order.status`: only `Pending`, `Confirmed`, `Preparing`, `Ready`, `Completed`, or `Cancelled`, with `DEFAULT 'Pending'`.
- **DECIMAL(10,2)** for all money columns, to avoid floating-point rounding.
- **DEFAULT 1** on `menu_item.available`.
- **CHECK constraints** stop invalid amounts from being saved, even by SQL run outside the app:

| Constraint | Table | Rule | Prevents |
|---|---|---|---|
| `chk_menu_price` | `menu_item` | `price >= 0` | Negative menu prices |
| `chk_order_item_quantity` | `order_item` | `quantity > 0` | Order lines with zero or negative quantity |
| `chk_order_item_unit_price` | `order_item` | `unit_price >= 0` | Negative prices on order lines |
| `chk_order_total` | `order` | `total_amount >= 0` | Negative order totals |

The application adds stricter rules on top of these:
- checkout accepts only whole-number quantities from 1 to 20 (`lib/validation.ts`);
- checkout recomputes totals from database prices instead of trusting the browser;
- the admin price field has `min="0"`.

### Cascading actions

| Foreign key | ON DELETE | Effect |
|---|---|---|
| `menu_item.restaurant_id` → `restaurant` | **CASCADE** | Deleting a restaurant deletes its menu items. |
| `order.restaurant_id` → `restaurant` | **CASCADE** | Deleting a restaurant deletes its orders. |
| `order_item.menu_item_id` → `menu_item` | **CASCADE** | Deleting a menu item deletes the order lines that refer to it. |
| `menu_item.category_id` → `food_category` | NO ACTION | Deleting a category that is in use is blocked. The admin screen first sets those items' category to `NULL`, then deletes the category (an application-level "set null"). |
| `order.customer_id` → `customer` | NO ACTION | A customer who has orders cannot be deleted, which protects order history. |
| `order_item.order_id` → `order` | NO ACTION | An order cannot be deleted directly while it has lines. |

`ON UPDATE` is `NO ACTION` everywhere; primary keys are never changed.

So deleting a restaurant from the admin screen removes everything that belongs to it: its menu items, their order lines, and its orders.

## 9. CRUD Guide

The two core entities are **Restaurant** and **Menu Item**. Both have full Create, Read, Update, and Delete screens in the admin area, and both are also read by customers. Admin pages require logging in at `/admin/login`.

### Restaurant

| Operation | Screen / route | Control | Code and SQL |
|---|---|---|---|
| **Create** | `/admin/restaurants` | **Add** button → form dialog → **Save** | `createRestaurant` in `app/admin/restaurants/actions.ts` → `INSERT INTO restaurant` |
| **Read** | `/admin/restaurants` (table); `/customer/restaurants` (customer cards) | Opens on page load | `SELECT … FROM restaurant` |
| **Update** | `/admin/restaurants/[id]/edit` | **Edit** button next to the restaurant name → pre-filled dialog → **Save** | `updateRestaurant` → `UPDATE restaurant SET … WHERE restaurant_id = ?` |
| **Delete** | `/admin/restaurants` | **Delete** link in the Modify column → **Confirm Delete** dialog → **Yes, Delete** | `deleteRestaurant` → `DELETE FROM restaurant WHERE restaurant_id = ?` (cascades, see section 8) |

### Menu Item

| Operation | Screen / route | Control | Code and SQL |
|---|---|---|---|
| **Create** | `/admin/restaurants/[id]/edit` | **Add Menu Item** → dialog (name, category, description, price, available, image URL) → **Save** | `addMenu` → `INSERT INTO menu_item` |
| **Read** | `/admin/restaurants/[id]/edit` (cards with category); `/customer/restaurants/[id]` (customer menu) | Opens on page load | `SELECT … FROM menu_item m LEFT JOIN food_category c …` |
| **Update** | `/admin/restaurants/[id]/edit` | **Edit** on a menu card → pre-filled dialog → **Save** | `updateMenu` → `UPDATE menu_item SET … WHERE menu_item_id = ?` |
| **Delete** | `/admin/restaurants/[id]/edit` | **Delete** on a menu card → browser confirmation | `deleteMenu` → `DELETE FROM menu_item WHERE menu_item_id = ?` |

### Other entities

| Entity | Operations | Where |
|---|---|---|
| Food Category | Create, Read, Update, Delete | `/admin/categories`: **Add Category**, table, **Edit**, **Delete** (`app/admin/categories/action.ts`) |
| Customer | Create, Read | `/customer/register` creates an account; login reads it |
| Order and Order Item | Create, Read | Checkout on `/customer/cart` creates them; `/customer/orders` and `/customer/orders/[id]` read them |

After every change, the server action calls `revalidatePath()` so the page shows the new data.

## 10. JOIN Report

**Report:** Customer Order Report. It lists every line of every order, with who ordered it, what they ordered, and what they paid.

![JOIN report: customer orders](screenshots/16-join-report.png)

**Tables joined:**

| Table | Joined on | Columns in the report |
|---|---|---|
| `customer` | | `customer_name` (first and last name) |
| `order` | `customer.customer_id = order.customer_id` | `order_id`, `order_date`, `order_total` (`total_amount`) |
| `order_item` | `order.order_id = order_item.order_id` | `quantity`, `unit_price` |
| `menu_item` | `order_item.menu_item_id = menu_item.menu_item_id` | `item_name` |

`line_total` is calculated as `quantity × unit_price`.

**Information it provides:** the report has one row per order line, sorted by customer name with each customer's newest order first. It shows:
- **What each customer ordered and when:** for example, Marie Pierre's orders #13 and #8.
- **How each order adds up.** The line totals of an order add up to its order total. Order #6 is 4.49 + 8.98 + 11.97 = 25.44, and order #25 is 11.98 + 9.98 + 39.98 = 61.94.
- **The price paid at the time of purchase.** `unit_price` comes from `order_item`, not from the current menu, so price changes stay visible in the history. For example, Poul Fri was 13.99 in orders #15 and #23 and 14.50 in later orders.

Without the joins, `order` and `order_item` hold only ID numbers and amounts. The joins turn them into a readable sales history per customer.

## 11. Screenshots

All screenshots are stored in [`screenshots/`](screenshots/) and were captured from the running application.

### Customer

**1. Home page: choose Customer or Admin login**
![Home page](screenshots/01-home.png)

**2. Customer registration form (Create: customer)**
![Customer registration](screenshots/02-customer-register.png)

**3. Login validation: wrong email or password is rejected**
![Login validation error](screenshots/03-login-validation.png)

**4. Restaurant list (Read: restaurant)**
![Restaurant list](screenshots/04-customer-restaurants.png)

**5. Restaurant menu with Add to cart (Read: menu item)**
![Restaurant menu](screenshots/05-restaurant-menu.png)

**6. Cart with quantities and total, ready for checkout**
![Cart](screenshots/06-cart.png)

**7. Order history (Read: order)**
![Order history](screenshots/07-order-history.png)

**8. Order details page (order + order_item + menu_item)**
![Order details page](screenshots/08-order-details-join.png)

### Admin

**9. Restaurant management table (Read: restaurant)**
![Admin restaurant table](screenshots/09-admin-restaurants.png)

**10. Add restaurant dialog (Create: restaurant)**
![Add restaurant dialog](screenshots/10-admin-create-restaurant.png)

**11. Restaurant edit page with its menu items (Read: menu item, with category from LEFT JOIN)**
![Admin menu items](screenshots/11-admin-menu-items.png)

**12. Edit restaurant dialog, pre-filled (Update: restaurant)**
![Edit restaurant dialog](screenshots/12-admin-update-restaurant.png)

**13. Add menu item dialog (Create: menu item)**
![Add menu item dialog](screenshots/13-admin-create-menu-item.png)

**14. Delete confirmation (Delete: restaurant)**
![Delete restaurant confirmation](screenshots/14-admin-delete-restaurant.png)

**15. Food category management (CRUD: food category)**
![Category management](screenshots/15-admin-categories.png)

### Database

**16. JOIN report: Customer Order Report (customer + order + order_item + menu_item), run in MySQL Workbench**
![JOIN report](screenshots/16-join-report.png)

## 12. Testing Notes

**Test environment:** Windows 11, Node.js 26.13.0, npm 11.20.0, MySQL Server 26.7.0 (strict SQL mode), Next.js 16.4.6.

### Integrity constraints and validation (automated)

Run:

```bash
node scripts/test-constraints.mjs
```

The script builds a temporary database from `scripts/schema.sql` and the seed data. It runs each test inside a transaction that is rolled back, then drops the temporary database, so real data is never changed. Result of the latest run: **24 passed, 0 failed**.

| Area | Test | Result |
|---|---|---|
| Cart validation | Empty cart; quantity 0, 21, or 2.5; item id `abc` | All rejected with a clear message |
| Cart validation | Valid cart | Accepted |
| UNIQUE | Duplicate customer email; duplicate category name | Rejected (`ER_DUP_ENTRY`) |
| FOREIGN KEY | Menu item for a missing restaurant; order for a missing customer; order line for a missing order | Rejected (`ER_NO_REFERENCED_ROW_2`) |
| ENUM | Order status `Shipped` | Rejected (`WARN_DATA_TRUNCATED`) |
| NOT NULL | Restaurant without a name | Rejected (`ER_BAD_NULL_ERROR`) |
| CHECK | Negative menu price (insert and update); order line with quantity 0; negative unit price; negative order total | Rejected (`ER_CHECK_CONSTRAINT_VIOLATED`) |
| NO ACTION | Delete a customer who has orders; delete a category still in use | Blocked (`ER_ROW_IS_REFERENCED_2`) |
| App-level set null | Delete a category the way the admin screen does (category #6, Sides) | Category deleted; its 3 menu items kept with no category |
| CASCADE | Delete restaurant #4 | Its 10 menu items and 13 orders removed |
| CASCADE | Delete a menu item that appears in past orders (#25, Kabrit Nan Sos) | Its 9 order lines removed |
| JOIN | Order details query for order #5 | One row per order line (2 rows) |

The tests pick these rows from the seed data when they run, so they keep working if `scripts/data/` is replaced with a new export.

### Login, API, and access control (against the running app)

| Test | How | Result |
|---|---|---|
| Login with empty fields | `POST /api/auth/login` with `{}` | HTTP 400 "Please enter your email and password." |
| Login with an unknown email or wrong password | `POST /api/auth/login` | HTTP 401 "Invalid email or password." (also shown in screenshot 3) |
| Malformed request | `POST /api/auth/login` with a body that is not JSON | HTTP 400 "Invalid request." |
| Customer pages without logging in | Open `/customer/orders` and `/customer/restaurants` | Redirected to `/customer/login` |
| Admin pages without logging in | Open `/admin/restaurants` and `/admin/categories` | Redirected to `/admin/login` |

### Features (manual, in the browser)

Each screen in section 11 was opened in the browser and checked against the database contents:
- the restaurant list and menus;
- the cart;
- order history and order details;
- the admin create, update, and delete dialogs (screenshots 10–14).

The screenshots record the results. The SQL statements behind create, update, and delete are covered by the automated tests above.

### Setup script

The setup script was tested on a fresh copy of the project:

- **Fresh install:** it installed 389 packages, created the database and all 7 tables, loaded the seed data, and started the app. The restaurant list loaded from the new database.
- **Second run:** it skipped the work already done and did not load the data twice.
- **Wrong MySQL password:** it explained the error and offered to re-enter the settings.
- **Special characters:** a password containing `$` and `#` was saved and read back correctly.
- **Busy port:** when port 3000 was already in use, it used the next free port.

### Known limitation

Because `order_item.menu_item_id` cascades, deleting a menu item also removes it from past orders. Those orders keep their original `total_amount`, so an old order's lines may no longer add up to its total.
