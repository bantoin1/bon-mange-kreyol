import Link from "next/link";
import { loginAdmin } from "../actions";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="p-8 flex justify-center">
      <form action={loginAdmin} className="w-80 border p-6 rounded">
        <h1 className="text-2xl font-bold mb-4">Admin Log in</h1>

        <div className="mb-4">
          <label className="block mb-1">Email</label>
          <input
            name="email"
            type="email"
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1">Password</label>
          <input
            name="password"
            type="password"
            required
            className="w-full border p-2 rounded"
          />
        </div>

        {error && (
          <p className="text-red-600 mb-4">Wrong email or password.</p>
        )}

        <button
          type="submit"
          className="w-full bg-gray-800 text-white p-2 rounded mb-2"
        >
          Log in
        </button>

        <Link
          href="/admin/register"
          className="block w-full text-center border p-2 rounded"
        >
          Register
        </Link>
      </form>
    </main>
  );
}