import { Suspense } from "react";
import { db } from "@/lib/db";
import Link from "next/link"
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function OrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Order Details</h1>
      <Link href="/customer/orders" className="text-blue-500 hover:underline">
        &larr; Back to Orders
      </Link>

      <Suspense fallback={<p>Loading order details.</p>}>
        <OrderData params={params} />
      </Suspense>
    </main>
  );
}

async function OrderData({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
   const cookieStore = await cookies();
  const user = cookieStore.get("token");
    
      if (!user) {
        redirect("/customer/login");
      }

  const [rows] = await db.query(
    `SELECT *
     FROM \`order\` AS o
     JOIN order_item AS oi
       ON o.order_id = oi.order_id
     JOIN menu_item AS mi
       ON oi.menu_item_id = mi.menu_item_id
     WHERE o.order_id = ?`,
    [id]
  );

  const orders = rows as any[];

  if (orders.length === 0) {
    return <p>Order not found.</p>;
  }

  const firstDate = orders[0].order_date;
  const totalAmount = orders[0].total_amount;

  return (
    <>
      <p className="mt-4">
        Order ID: {id} | Date:{" "}
        {new Date(firstDate).toLocaleDateString()} | Total Amount: $
        {Number(totalAmount).toFixed(2)}
      </p>

      <div className="mt-6 space-y-4">
        {orders.map((item) => (
          <div
            key={item.menu_item_id}
            className="flex items-center justify-between"
          >
            <span>{item.item_name}</span>

            <span>
              ${Number(item.price).toFixed(2)} x {item.quantity} = $
              {(Number(item.price) * Number(item.quantity)).toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}