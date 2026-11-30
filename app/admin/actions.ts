"use server";

import { db } from "@/lib/db";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

export async function registerAdmin(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const hashedPassword = await bcrypt.hash(password, 10);

  await db.query(
    "INSERT INTO admin (name, email, password) VALUES (?, ?, ?)",
    [name, email, hashedPassword]
  );

  redirect("/admin/login");
}

export async function loginAdmin(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const [rows] = await db.query(
    "SELECT * FROM admin WHERE email = ?",
    [email]
  );
  const admin = (rows as any[])[0];

  if (!admin) {
    redirect("/admin/login?error=1");
  }

  const isMatch = await bcrypt.compare(password, admin.password);

  if (!isMatch) {
    redirect("/admin/login?error=1");
  }

  const cookieStore = await cookies();
  cookieStore.set("admin_token", admin.admin_id.toString());

  redirect("/admin/restaurants");
}