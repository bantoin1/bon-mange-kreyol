// Tests the database integrity rules and the cart validation.
//
//   node scripts/test-constraints.mjs
//
// Uses the MySQL connection from .env.local, builds a temporary database ("bmk_constraint_test")
// from scripts/schema.sql and the sample data, runs every test inside a transaction that is
// rolled back, and drops the temporary database at the end. Your real database is not touched.

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const requireFromProject = createRequire(path.join(ROOT, "package.json"));
requireFromProject("@next/env").loadEnvConfig(ROOT, true, { info() {}, error() {} });
const mysql = requireFromProject("mysql2/promise");
const TEST_DB = "bmk_constraint_test";

let passed = 0;
let failed = 0;
function report(ok, name, detail) {
  ok ? passed++ : failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.length > 1 || r[0] !== "");
}

async function testCartValidation() {
  console.log("\n== Cart validation (lib/validation.ts)");
  let validateCart;
  try {
    ({ validateCart } = await import(pathToFileURL(path.join(ROOT, "lib", "validation.ts")).href));
  } catch {
    console.log("SKIP  needs Node.js 22.18 or newer to load TypeScript files directly");
    return;
  }
  const cases = [
    ["empty cart is rejected", [], false],
    ["quantity 0 is rejected", [{ id: "1", quantity: 0 }], false],
    ["quantity 21 is rejected", [{ id: "1", quantity: 21 }], false],
    ["quantity 2.5 is rejected", [{ id: "1", quantity: 2.5 }], false],
    ["item id 'abc' is rejected", [{ id: "abc", quantity: 1 }], false],
    ["valid cart is accepted", [{ id: "3", quantity: 2 }, { id: "4", quantity: 1 }], true],
  ];
  for (const [name, items, shouldPass] of cases) {
    const result = validateCart(items);
    report(result.ok === shouldPass, name, result.ok ? "ok" : result.error);
  }
}

async function testDatabase() {
  console.log("\n== Database integrity (temporary database built from scripts/schema.sql)");
  const c = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
  });
  const [databases] = await c.query("SHOW DATABASES");
  if (databases.some((r) => Object.values(r)[0] === TEST_DB)) {
    await c.end();
    throw new Error(`The database ${TEST_DB} already exists. Drop it first; this script will not touch it.`);
  }

  await c.query(`CREATE DATABASE ${TEST_DB}`);
  try {
    await c.query(`USE ${TEST_DB}`);
    await c.query(readFileSync(path.join(ROOT, "scripts", "schema.sql"), "utf8"));
    const seed = [["food_category", "FoodCategory"], ["restaurant", "Restaurant"], ["menu_item", "MenuItem"],
      ["customer", "Customer"], ["admin", "Admin"], ["order", "Order"], ["order_item", "OrderItem"]];
    for (const [table, file] of seed) {
      const [header, ...rows] = parseCsv(readFileSync(path.join(ROOT, "scripts", "data", `${file}.csv`), "utf8"));
      await c.query(`INSERT INTO \`${table}\` (${header.map((h) => `\`${h}\``).join(",")}) VALUES ?`,
        [rows.map((r) => header.map((_, i) => (r[i] === "" ? null : r[i])))]);
    }

    const count = async (sql, params) => Number((await c.query(sql, params))[0][0].n);
    async function firstId(sql) {
      const [rows] = await c.query(sql);
      return rows.length ? Number(Object.values(rows[0])[0]) : null;
    }

    // The tests use rows that exist in the seed data instead of fixed ID numbers,
    // so they keep working when scripts/data is replaced with a new export.
    const ids = {
      customer: await firstId("SELECT customer_id FROM customer ORDER BY customer_id LIMIT 1"),
      restaurant: await firstId("SELECT restaurant_id FROM restaurant ORDER BY restaurant_id LIMIT 1"),
      menuItem: await firstId("SELECT menu_item_id FROM menu_item ORDER BY menu_item_id LIMIT 1"),
      orderWithLines: await firstId("SELECT order_id FROM order_item ORDER BY order_id LIMIT 1"),
      usedCategory: await firstId("SELECT category_id FROM menu_item WHERE category_id IS NOT NULL GROUP BY category_id ORDER BY COUNT(*) DESC, category_id LIMIT 1"),
      restaurantWithOrders: await firstId("SELECT m.restaurant_id FROM menu_item m JOIN `order` o ON o.restaurant_id = m.restaurant_id GROUP BY m.restaurant_id ORDER BY m.restaurant_id LIMIT 1"),
      orderedMenuItem: await firstId("SELECT menu_item_id FROM order_item GROUP BY menu_item_id ORDER BY COUNT(*) DESC, menu_item_id LIMIT 1"),
    };
    const missing = Object.keys(ids).filter((key) => ids[key] === null);
    if (missing.length) throw new Error(`The seed data has no rows for these tests: ${missing.join(", ")}`);

    async function inRollback(fn) {
      await c.beginTransaction();
      try { return await fn(); } finally { await c.rollback(); }
    }
    async function expectRejected(name, sql, expectedCode) {
      await inRollback(async () => {
        try {
          await c.query(sql);
          report(false, name, "MySQL accepted it");
        } catch (e) {
          report(e.code === expectedCode, name, e.code);
        }
      });
    }

    await expectRejected("duplicate customer email is rejected",
      "INSERT INTO customer (first_name,last_name,email) SELECT 'A','B',email FROM customer LIMIT 1", "ER_DUP_ENTRY");
    await expectRejected("duplicate category name is rejected",
      "INSERT INTO food_category (category_name) SELECT category_name FROM food_category LIMIT 1", "ER_DUP_ENTRY");
    await expectRejected("menu item for a missing restaurant is rejected",
      "INSERT INTO menu_item (restaurant_id,item_name,price) VALUES (9999,'Ghost',5)", "ER_NO_REFERENCED_ROW_2");
    const { customer, restaurant, menuItem, orderWithLines, usedCategory, restaurantWithOrders, orderedMenuItem } = ids;

    await expectRejected("order for a missing customer is rejected",
      `INSERT INTO \`order\` (customer_id,restaurant_id,order_date,total_amount) VALUES (9999,${restaurant},NOW(),10)`, "ER_NO_REFERENCED_ROW_2");
    await expectRejected("order item for a missing order is rejected",
      `INSERT INTO order_item (order_id,menu_item_id,quantity,unit_price) VALUES (9999,${menuItem},1,5)`, "ER_NO_REFERENCED_ROW_2");
    await expectRejected("order status outside the ENUM is rejected",
      `INSERT INTO \`order\` (customer_id,restaurant_id,order_date,status,total_amount) VALUES (${customer},${restaurant},NOW(),'Shipped',10)`, "WARN_DATA_TRUNCATED");
    await expectRejected("restaurant without a name is rejected",
      "INSERT INTO restaurant (restaurant_name,address) VALUES (NULL,'x')", "ER_BAD_NULL_ERROR");
    await expectRejected("negative menu price is rejected (chk_menu_price)",
      `INSERT INTO menu_item (restaurant_id,item_name,price) VALUES (${restaurant},'Negative',-5)`, "ER_CHECK_CONSTRAINT_VIOLATED");
    await expectRejected("changing a price to a negative value is rejected (chk_menu_price)",
      `UPDATE menu_item SET price = -1 WHERE menu_item_id = ${menuItem}`, "ER_CHECK_CONSTRAINT_VIOLATED");
    await expectRejected("order line with quantity 0 is rejected (chk_order_item_quantity)",
      `INSERT INTO order_item (order_id,menu_item_id,quantity,unit_price) VALUES (${orderWithLines},${menuItem},0,5)`, "ER_CHECK_CONSTRAINT_VIOLATED");
    await expectRejected("order line with a negative unit price is rejected (chk_order_item_unit_price)",
      `INSERT INTO order_item (order_id,menu_item_id,quantity,unit_price) VALUES (${orderWithLines},${menuItem},1,-5)`, "ER_CHECK_CONSTRAINT_VIOLATED");
    await expectRejected("order with a negative total is rejected (chk_order_total)",
      `INSERT INTO \`order\` (customer_id,restaurant_id,order_date,total_amount) VALUES (${customer},${restaurant},NOW(),-10)`, "ER_CHECK_CONSTRAINT_VIOLATED");
    await expectRejected("deleting a customer who has orders is blocked",
      "DELETE FROM customer WHERE customer_id = (SELECT customer_id FROM `order` LIMIT 1)", "ER_ROW_IS_REFERENCED_2");
    await expectRejected("deleting a category still used by menu items is blocked",
      `DELETE FROM food_category WHERE category_id = ${usedCategory}`, "ER_ROW_IS_REFERENCED_2");

    await inRollback(async () => {
      const linked = await count(`SELECT COUNT(*) n FROM menu_item WHERE category_id = ${usedCategory}`);
      const before = await count("SELECT COUNT(*) n FROM menu_item");
      await c.query(`UPDATE menu_item SET category_id = NULL WHERE category_id = ${usedCategory}`);
      await c.query(`DELETE FROM food_category WHERE category_id = ${usedCategory}`);
      const after = await count("SELECT COUNT(*) n FROM menu_item");
      const gone = (await count(`SELECT COUNT(*) n FROM food_category WHERE category_id = ${usedCategory}`)) === 0;
      report(linked > 0 && gone && after === before,
        "category delete as done by the app keeps its menu items (category set to NULL)",
        `category #${usedCategory}, ${linked} items kept`);
    });

    await inRollback(async () => {
      const menu = await count(`SELECT COUNT(*) n FROM menu_item WHERE restaurant_id = ${restaurantWithOrders}`);
      const orders = await count(`SELECT COUNT(*) n FROM \`order\` WHERE restaurant_id = ${restaurantWithOrders}`);
      await c.query(`DELETE FROM restaurant WHERE restaurant_id = ${restaurantWithOrders}`);
      const left = await count(`SELECT (SELECT COUNT(*) FROM menu_item WHERE restaurant_id = ${restaurantWithOrders}) + ` +
        `(SELECT COUNT(*) FROM \`order\` WHERE restaurant_id = ${restaurantWithOrders}) AS n`);
      report(menu > 0 && orders > 0 && left === 0, "deleting a restaurant cascades to its menu items and orders",
        `restaurant #${restaurantWithOrders}: ${menu} menu items, ${orders} orders removed`);
    });

    await inRollback(async () => {
      const lines = await count(`SELECT COUNT(*) n FROM order_item WHERE menu_item_id = ${orderedMenuItem}`);
      await c.query(`DELETE FROM menu_item WHERE menu_item_id = ${orderedMenuItem}`);
      const left = await count(`SELECT COUNT(*) n FROM order_item WHERE menu_item_id = ${orderedMenuItem}`);
      report(lines > 0 && left === 0, "deleting a menu item cascades to its order lines",
        `menu item #${orderedMenuItem}: ${lines} order lines removed`);
    });

    const [joined] = await c.query(
      "SELECT mi.item_name, oi.quantity FROM `order` AS o JOIN order_item AS oi ON o.order_id = oi.order_id " +
        "JOIN menu_item AS mi ON oi.menu_item_id = mi.menu_item_id WHERE o.order_id = ?", [orderWithLines]);
    const lines = await count("SELECT COUNT(*) n FROM order_item WHERE order_id = ?", [orderWithLines]);
    report(joined.length === lines && lines > 0, "order details JOIN returns one row per order line",
      `order #${orderWithLines}: ${joined.length} rows`);
  } finally {
    await c.query(`DROP DATABASE ${TEST_DB}`);
    await c.end();
  }
}

try {
  await testCartValidation();
  await testDatabase();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  console.error(`\nERROR ${error.message}`);
  process.exitCode = 1;
}
