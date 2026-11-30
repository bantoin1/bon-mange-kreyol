import { db } from "@/lib/db";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
export default async function OrdersPage() {
    const cookieStore = await cookies();
    const user = await getCurrentUser();
    
      if (!user) {
        redirect("/customer/login");
      }
    const [rows] = await db.query(
        "SELECT order_id, order_date, total_amount FROM `Order` WHERE customer_id = ? ORDER BY order_date DESC",
  [user.customerId]
    );
    const orders = rows as { order_id: number; order_date: Date; total_amount: number }[];
  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">My orders</h1>
        <ul className="mt-4 space-y-8">
            {orders.map((order) => (
                <li key={order.order_id} className="flex items-center">
                <span className="w-[450px]">
                    Order number: #{order.order_id} | Date submitted{" "}
                    {order.order_date.toLocaleDateString()}
                </span>

                <Link href={`/customer/orders/${order.order_id}`}>
                    <button className="bg-blue-500 text-white px-4 py-2 rounded">
                        View Details
                    </button>
                </Link>
                </li>
            ))}
        </ul>
    </main>
  );
}