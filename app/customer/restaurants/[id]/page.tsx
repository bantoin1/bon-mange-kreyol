export const instant = false;
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { db } from "@/lib/db";
import AddToCartButton from "@/components/AddToCartButton";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

type Restaurant = {
  restaurant_id: number;
  restaurant_name: string;
  address: string;
  description: string | null;
};

type MenuItem = {
  menu_item_id: number;
  restaurant_id: number;
  item_name: string;
  description: string | null;
  price: number;
  available: boolean;
  image_url: string | null;
};

async function RestaurantDetails({ id }: { id: string }) {
   const cookieStore = await cookies();
      const user = cookieStore.get("token");
      
        if (!user) {
          redirect("/customer/login");
        }
  const [restRows] = await db.query(
    "SELECT restaurant_id, restaurant_name, address, description FROM Restaurant WHERE restaurant_id = ?",
    [id]
  );
  const restaurant = (restRows as Restaurant[])[0];
  if (!restaurant) notFound();

  const [menuRows] = await db.query(
    "SELECT menu_item_id, restaurant_id, item_name, description, price, available, image_url FROM menu_item WHERE restaurant_id = ?",
    [id]
  );
  const menu = menuRows as MenuItem[];
return (
    <>
      <h1 className="text-2xl font-bold">{restaurant.restaurant_name}</h1>
      <p className="text-gray-600 dark:text-gray-400">{restaurant.address}</p>
      <p className="mt-2">{restaurant.description}</p>

      <h2 className="text-xl font-semibold mt-6">Menu</h2>
      <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mt-4">
        {menu.map((m) => {
          let actionButton;

          if (m.available) {
            actionButton = (
              <AddToCartButton
                item={{
                  id: String(m.menu_item_id),
                  name: m.item_name,
                  price: Number(m.price),
                  restaurantId: String(restaurant.restaurant_id),
                }}
              />
            );
          } else {
            actionButton = (
              <button
                disabled
                className="bg-gray-400 text-white px-4 py-2 rounded cursor-not-allowed"
              >
                Out of Stock
              </button>
            );
          }

          return (
            <li
              key={m.menu_item_id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden"
            >
              <Image
                src={m.image_url ?? "/restaurant1.jpg"}
                alt={m.item_name}
                width={400}
                height={200}
                className="w-full h-48 object-cover"
              />
              <div className="p-4">
                <h3 className="text-lg font-semibold text-center">{m.item_name}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-center">
                  ${Number(m.price).toFixed(2)}
                </p>
                <p className="text-gray-600 dark:text-gray-400 text-center">{m.description}</p>
                <div className="flex justify-center mt-4">
                  {actionButton}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default async function RestaurantPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="p-8">
      <Link href="/customer/restaurants" className="text-blue-600 hover:underline">
        ← Back
      </Link>
      <Suspense fallback={<p className="mt-6">Loading...</p>}>
        <RestaurantDetails id={id} />
      </Suspense>
    </main>
  );
}