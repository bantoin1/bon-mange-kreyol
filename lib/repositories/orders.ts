import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { CheckoutLine } from "@/lib/validation";

export class OrderError extends Error {}

export async function createOrder(lines: CheckoutLine[]): Promise<number> {
  const user = await getCurrentUser();
  if (!user) {
    throw new OrderError("You must be logged in to place an order.");
  }
  const customerId = Number(user.customerId);
  let restaurantId: number | null = null;
  let total = 0;
  const itemsToSave = [];
  for (const line of lines) {
    const [rows] = await db.query<RowDataPacket[]>(
      "SELECT menu_item_id, restaurant_id, item_name, price, available FROM menu_item WHERE menu_item_id = ?",
      [line.menuItemId]
    );
    const item = rows[0];

    if (!item) {
      throw new OrderError("An item in your cart no longer exists.");
    }
    if (!item.available) {
      throw new OrderError(`${item.item_name} is currently unavailable.`);
    }


    if (restaurantId === null) {
      restaurantId = Number(item.restaurant_id);
    } else if (restaurantId !== Number(item.restaurant_id)) {
      throw new OrderError("Please order from one restaurant at a time.");
    }

    // Add to the total price
    const price = Number(item.price);
    total += price * line.quantity;

    itemsToSave.push({
      menuItemId: line.menuItemId,
      quantity: line.quantity,
      price: price,
    });
  }


  const [orderResult] = await db.query<ResultSetHeader>(
    "INSERT INTO `Order` (customer_id, restaurant_id, order_date, total_amount) VALUES (?, ?, NOW(), ?)",
    [customerId, restaurantId, total.toFixed(2)]
  );
  const orderId = orderResult.insertId;

  for (const item of itemsToSave) {
    await db.query(
      "INSERT INTO Order_Item (order_id, menu_item_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
      [orderId, item.menuItemId, item.quantity, item.price]
    );
  }

  return orderId;
}