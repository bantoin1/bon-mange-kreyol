import Link from "next/link";
import { registerUser } from "./actions";

export default function RegisterPage() {
  return (
    <main className="p-8 flex justify-center">
      <form action={registerUser} className="w-80 border p-6 rounded">
        <h1 className="text-2xl font-bold mb-4">Register</h1>

        <div className="mb-4">
          <label className="block mb-1">First Name</label>
          <input
            name="first_name"
            type="text"
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1">Last Name</label>
          <input
            name="last_name"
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
          <label className="block mb-1">Phone</label>
          <input
            name="phone"
            type="text"
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1">Address</label>
          <input
            name="address"
            type="text"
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
          className="w-full bg-blue-600 text-white p-2 rounded mb-2"
        >
          Register
        </button>

        <Link
          href="/customer/login"
          className="block w-full text-center border p-2 rounded"
        >
          Back to Log in
        </Link>
      </form>
    </main>
  );
}