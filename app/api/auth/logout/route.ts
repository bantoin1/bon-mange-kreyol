import { cookies } from "next/headers";
import { clearAuthCookie } from "@/lib/auth";

export async function POST() {
  await clearAuthCookie();

  const cookieStore = await cookies();
  cookieStore.delete("admin_token");

  return Response.json({ success: true });
}