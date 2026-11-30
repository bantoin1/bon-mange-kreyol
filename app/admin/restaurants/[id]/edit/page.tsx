import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { db } from "@/lib/db";
import FormDialog from "@/components/Modal";
import DeleteButton from "@/components/DeleteButton";
import {
  updateRestaurant,
  deleteRestaurant,
  addMenu,
  updateMenu,
  deleteMenu,
} from "@/app/admin/restaurants/actions";

type Restaurant = {
  restaurant_id: number;
  restaurant_name: string;
  address: string;
  phone: string | null;
  email: string | null;
  description: string | null;
  image_url: string | null;
};

type Category = {
  category_id: number;
  category_name: string;
};

type MenuItem = {
  menu_item_id: number;
  restaurant_id: number;
  category_id: number | null;
  category_name: string | null;
  item_name: string;
  description: string | null;
  price: number;
  available: boolean;
  image_url: string | null;
};

async function RestaurantDetails({ id }: { id: string }) {
  const [Rows] = await db.query(
    "SELECT restaurant_id, restaurant_name, address, phone, email, description, image_url FROM restaurant WHERE restaurant_id = ?",
    [id]
  );
  const restaurant = (Rows as Restaurant[])[0];
  if (!restaurant) notFound();

  const [menuRows] = await db.query(
    `SELECT m.menu_item_id, m.restaurant_id, m.category_id, c.category_name,
            m.item_name, m.description, m.price, m.available, m.image_url
     FROM menu_item m
     LEFT JOIN food_category c ON m.category_id = c.category_id
     WHERE m.restaurant_id = ?`,
    [id]
  );
  const menu = menuRows as MenuItem[];

  const [categoryRows] = await db.query(
    "SELECT category_id, category_name FROM food_category"
  );
  const categories = categoryRows as Category[];

  return (
    <>
      <div className="flex justify-between items-center mb-4 mr-10">
        <h1 className="text-2xl font-bold">{restaurant.restaurant_name}</h1>
        <div className="flex gap-2">
          <FormDialog
            buttonLabel="Edit"
            fields={[
              { label: "Restaurant Name", name: "restaurant_name", type: "text", defaultValue: restaurant.restaurant_name },
              { label: "Address", name: "address", type: "text", defaultValue: restaurant.address },
              { label: "Phone", name: "phone", type: "text", defaultValue: restaurant.phone ?? "" },
              { label: "Email", name: "email", type: "text", defaultValue: restaurant.email ?? "" },
              { label: "Description", name: "description", type: "text", defaultValue: restaurant.description ?? "" },
              { label: "Image URL", name: "image_url", type: "text", defaultValue: restaurant.image_url ?? "" },
            ]}
            onSubmit={updateRestaurant.bind(null, restaurant.restaurant_id)}
          />
        
        </div>
      </div>

      <p className="text-gray-600 dark:text-gray-400">{restaurant.address}</p>
      <p className="mt-2">{restaurant.description}</p>

      <div className="flex justify-between items-center mb-4 mr-10 mt-6">
        <h2 className="text-xl font-semibold">Menu</h2>
        <FormDialog
          buttonLabel="Add Menu Item"
          fields={[
            { label: "Item Name", name: "item_name", type: "text" },
            {
              label: "Category",
              name: "category_id",
              type: "select",
              options: categories.map((c) => ({
                label: c.category_name,
                value: c.category_id.toString(),
              })),
            },
            { label: "Description", name: "description", type: "text" },
            { label: "Price", name: "price", step: "0.01", type: "number" , min: "0"},
           {label: "Available", name: "available", type: "select",defaultValue: "1",options: [
                          { label: "True", value: "1" },
                          { label: "False", value: "0" },
                        ],
                      },
            { label: "Image URL", name: "image_url", type: "text" },
          ]}
          onSubmit={addMenu.bind(null, restaurant.restaurant_id)}
        />
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mt-4">
        {menu.map((m) => (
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
              {m.category_name && (
                <p className="text-xs text-blue-600 dark:text-blue-400 text-center">
                  {m.category_name}
                </p>
              )}
              <p className="text-gray-600 dark:text-gray-400 text-center">
                ${Number(m.price).toFixed(2)}
              </p>
              <p className="text-gray-600 dark:text-gray-400 text-center">{m.description}</p>
              <div className="flex justify-center gap-2 mt-4">
                <FormDialog
                  buttonLabel="Edit"
                  fields={[
                    { label: "Item Name", name: "item_name", type: "text", defaultValue: m.item_name },
                    {
                      label: "Category",
                      name: "category_id",
                      type: "select",
                      defaultValue: m.category_id?.toString() ?? "",
                      options: categories.map((c) => ({
                        label: c.category_name,
                        value: c.category_id.toString(),
                      })),
                    },
                    { label: "Description", name: "description", type: "text", defaultValue: m.description ?? "" },
                    { label: "Price", name: "price", step: "0.01", type: "number", defaultValue: m.price.toString(), min: "0" },
                   {label: "Available", name: "available", type: "select",defaultValue: "1",options: [
                          { label: "True", value: "1" },
                          { label: "False", value: "0" },
                        ],
                      },
                    { label: "Image URL", name: "image_url", type: "text", defaultValue: m.image_url ?? "" },
                  ]}
                  onSubmit={updateMenu.bind(null, m.menu_item_id, restaurant.restaurant_id)}
                />
                <DeleteButton
                  onDelete={deleteMenu.bind(null, m.menu_item_id, restaurant.restaurant_id)}
                  message="Are you sure you want to delete this menu item?"
                />
              </div>
            </div>
          </li>
        ))}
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
      <Link href="/admin/restaurants" className="text-blue-600 hover:underline">
        ← Back
      </Link>
      <Suspense fallback={<p className="mt-6">Loading...</p>}>
        <RestaurantDetails id={id} />
      </Suspense>
    </main>
  );
}