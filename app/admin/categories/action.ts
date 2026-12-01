"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function updateCategory(categoryId: number, formData: FormData) {
  const category_name = formData.get("category_name") as string;

  await db.query(
    "UPDATE food_category SET category_name = ? WHERE category_id = ?",
    [category_name, categoryId]
  );

  revalidatePath("/admin/categories");
}

export async function deleteCategory(categoryId: number) {
  await db.query(
    "UPDATE menu_item SET category_id = NULL WHERE category_id = ?",
    [categoryId]
  );
  await db.query("DELETE FROM food_category WHERE category_id = ?", [categoryId]);

  revalidatePath("/admin/categories");
}

export async function createCategory(formData: FormData) {
  const category_name = formData.get("category_name") as string;
  try{
  await db.query(
    "INSERT INTO food_category (category_name) VALUES (?)",
    [category_name]
  );
  revalidatePath("/admin/categories");
  return { success: true, message: "Category created successfully" };
} catch (error) {
  console.error("Error creating category:", error);
  return { success: false, message: "Category already exists" };
}
}