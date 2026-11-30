import Link from "next/link";

export default function Home() {
  return (
    <main className="p-8 text-center">
      <h1 className="text-3xl font-bold mb-2">Welcome</h1>
      <p className="mb-8">Choose how you want to log in</p>

      <div className="flex justify-center gap-6">
        <div className="border p-6 rounded w-64">
          <h2 className="text-xl font-bold mb-2">Customer</h2>
          <p className="mb-4">Browse restaurants and order food</p>
          <Link
            href="/customer/login"
            className="bg-blue-600 text-white px-4 py-2 rounded inline-block"
          >
            Log in Customer
          </Link>
        </div>

        <div className="border p-6 rounded w-64">
          <h2 className="text-xl font-bold mb-2">Admin</h2>
          <p className="mb-4">Manage restaurants and menu items</p>
          <Link
            href="/admin/login"
            className="bg-gray-800 text-white px-4 py-2 rounded inline-block"
          >
            Log in Admin
          </Link>
        </div>
      </div>
    </main>
  );
}