import bcrypt from "bcryptjs";
import { findCustomerByEmail } from "@/lib/repositories/customers";
import { createToken, setAuthCookie } from "@/lib/auth";

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  // 1. Validate input
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email || !password) {
    return Response.json({ error: "Please enter your email and password." }, { status: 400 });
  }

  try {
    // 2. Look up the customer and compare the typed password with the stored hash
    const customer = await findCustomerByEmail(email);
    const passwordOk = customer?.password
      ? await bcrypt.compare(password, customer.password)
      : false;

    if (!customer || !passwordOk) {
      return Response.json({ error: "Invalid email or password." }, { status: 401 });
    }

    // 3. Create the token and store it in an httpOnly cookie
    const token = await createToken({
      customerId: customer.customer_id,
      name: `${customer.first_name} ${customer.last_name}`,
    });
    await setAuthCookie(token);

    return Response.json({ success: true });
  } catch (err) {
    console.error("Login failed:", err);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}