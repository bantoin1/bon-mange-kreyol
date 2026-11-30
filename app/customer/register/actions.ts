"use server";

import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

export async function registerUser(formData: FormData) {
  const first_name = formData.get("first_name") as string;
  const last_name = formData.get("last_name") as string;
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const address = formData.get("address") as string;
  const password = formData.get("password") as string;
  const hashedPassword = await bcrypt.hash(password, 10);

  await db.query(
    `INSERT INTO customer (first_name, last_name, email, phone, address, password) 
     VALUES (?, ?, ?, ?, ?, ?)`, [first_name, last_name, email, phone, address, hashedPassword]
  );

  redirect("/customer/login");
}