import Link from "next/link";
import { registerAdmin } from "../actions";

export default function AdminRegisterPage() {
  return (
    <main className="p-8 flex justify-center">
      <form action={registerAdmin} className="w-80 border p-6 rounded">
        <h1 className="text-2xl font-bold mb-4">Admin Register</h1>

        <div className="mb-4">
          <label className="block mb-1">Name</label>
          <input
            name="name"
            type="text"
            required
            className="w-full border p-2 rounded"
          />
        </div>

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

        <button
          type="submit"
          className="w-full bg-gray-800 text-white p-2 rounded mb-2"
        >
          Register
        </button>

        <Link
          href="/admin/login"
          className="block w-full text-center border p-2 rounded"
        >
          Back to Log in
        </Link>
      </form>
    </main>
  );
}