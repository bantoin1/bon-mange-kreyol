import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/lib/db";

import { deleteRestaurant, createRestaurant } from "@/app/admin/restaurants/actions";
import Alert from "@/components/Alert";
import FormDialog from "@/components/Modal";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

type Restaurant = {
  restaurant_id: number;
  restaurant_name: string;
  address: string;
  phone: string | null;
  email: string | null;
  description: string | null;
  image_url: string | null;
};

async function RestaurantList() {
  const cookieStore = await cookies();
  const adminToken = cookieStore.get("admin_token");

  if (!adminToken) {
    redirect("/admin/login");
  }
  await connection();

  const [rows] = await db.query(
    "SELECT restaurant_id, restaurant_name, address, phone, email, description, image_url FROM restaurant"
  );
  const restaurants = rows as Restaurant[];

  return (
    <table className="table-auto mt-6 w-full text-left">
      <thead>
        <tr>
          <th>Restaurant Name</th>
          <th>Address</th>
          <th>Phone</th>
          <th>Email</th>
          <th>Description</th>
          <th>Image</th>
          <th>Modify</th>
        </tr>
      </thead>
      <tbody>
        {restaurants.map((r) => (
          <tr key={r.restaurant_id}>
            <td>{r.restaurant_name}</td>
            <td>{r.address}</td>
            <td>{r.phone ?? "-"}</td>
            <td>{r.email ?? "-"}</td>
            <td>{r.description}</td>
            <td>
              {r.image_url && (
                <Image
                  src={r.image_url}
                  alt={r.restaurant_name}
                  width={100}
                  height={100}
                />
              )}
            </td>
            <td className="flex flex-col gap-2">
              <Link
                href={`/admin/restaurants/${r.restaurant_id}/edit`}
                className="text-blue-500 hover:underline"
              >
                Edit
              </Link>
              <Link
                href={`?deleteId=${r.restaurant_id}&deleteName=${encodeURIComponent(r.restaurant_name)}`}
                className="text-red-500 hover:underline"
              >
                Delete
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ deleteId?: string; deleteName?: string; deleted?: string }>;
}) {
  const { deleteId, deleteName, deleted } = await searchParams;

  async function confirmDelete() {
    "use server";
    if (!deleteId) return;
    await deleteRestaurant(Number(deleteId));
    redirect("/admin/restaurants?deleted=true");
  }

  return (
    <div className="flex flex-col">
      {deleted && <Alert message="Restaurant deleted successfully!" />}

      <main className="flex flex-col flex-1 w-full p-8">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">All Restaurants</h1>
          <FormDialog
            buttonLabel="Add"
            fields={[
              { label: "Restaurant Name", name: "restaurant_name", type: "text", required: true },
              { label: "Address", name: "address", type: "text",required: true },
              { label: "Phone", name: "phone", type: "tel",required: true, pattern: "[0-9]{3}-[0-9]{3}-[0-9]{4}", placeholder: "111-111-1111" },
              { label: "Email", name: "email", type: "email",required: true, placeholder: "brandon@example.com" },
              { label: "Description", name: "description", type: "text",required: true },
              { label: "Image URL", name: "image_url", type: "url",required: true, placeholder: "https://brandon-fittech.com" },
            ]}
            onSubmit={createRestaurant}
          />
        </div>
        <h6 className="text-lg text-gray-600 dark:text-gray-400">
          Discover the best restaurants in your area
        </h6>
        <Suspense fallback={<p className="mt-6">Loading restaurants...</p>}>
          <RestaurantList />
        </Suspense>
      </main>

      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-sm">
            <h2 className="text-lg font-bold mb-2">Confirm Delete</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Are you sure you want to delete{" "}
              <strong>{deleteName ?? "this restaurant"}</strong>?
            </p>

            <div className="flex justify-end gap-2">
              <Link
                href="/admin/restaurants"
                className="px-4 py-2 rounded-lg border"
              >
                Cancel
              </Link>
              <form action={confirmDelete}>
                <button
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
                >
                  Yes, Delete
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}