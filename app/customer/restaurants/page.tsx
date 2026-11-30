import { Suspense } from "react";
import Image from "next/image";
import { connection } from "next/server";
import { db } from "@/lib/db";
import Link from 'next/link'; 
import { cookies } from "next/headers";
import { redirect } from "next/navigation";


type Restaurant = {
  restaurant_id: number;
  restaurant_name: string;
  address: string;
  description: string | null;
  image_url: string | null;
};

async function RestaurantList() {
  await connection();
  const [rows] = await db.query(
    "SELECT restaurant_id, restaurant_name, address, description, image_url FROM Restaurant"
  );
  //console.log(rows);
  const restaurants = rows as Restaurant[];
  //console.log(restaurants);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-6">
      {restaurants.map((r) => (
        <Link key={r.restaurant_id} href ={`/customer/restaurants/${r.restaurant_id}`}className="cursor-pointer bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
          <Image
            src={r.image_url ?? "/restaurant1.jpg"}
            alt={r.restaurant_name}
            width={400}
            height={300}
            className="w-full h-48 object-cover"
          />
          <div className="p-4">
            <h2 className="text-lg font-semibold">{r.restaurant_name}</h2>
            <p className="text-gray-600 dark:text-gray-400">{r.address}</p>
            <p className="text-gray-600 dark:text-gray-400">{r.description}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default async function Home() {
  const cookieStore = await cookies();
  const user = cookieStore.get("token");

  if (!user) {
    redirect("/customer/login");
  }
  return (
    <div className="flex flex-col">
      <main className="flex flex-col flex-1 w-full p-8">
        <h1 className="text-2xl font-bold">All Restaurants</h1>
        <h6 className="text-lg text-gray-600 dark:text-gray-400">
          Discover the best restaurants in your area
        </h6>
        <Suspense fallback={<p className="mt-6">Loading restaurants...</p>}>
          <RestaurantList />
        </Suspense>
      </main>
    </div>
  );
}
