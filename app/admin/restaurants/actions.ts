"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function updateRestaurant(
  restaurantId: number,
  formData: FormData
) {
  const restaurant_name = formData.get("restaurant_name") as string;
  const address = formData.get("address") as string;
  const phone = formData.get("phone") as string;
  const email = formData.get("email") as string;
  const description = formData.get("description") as string;
  const image_url = formData.get("image_url") as string;

  await db.query(
    `UPDATE restaurant 
     SET restaurant_name = ?, address = ?, phone = ?, email = ?, description = ?, image_url = ? 
     WHERE restaurant_id = ?`,
    [restaurant_name, address, phone, email, description, image_url, restaurantId]
  );

  revalidatePath(`/admin/restaurants/${restaurantId}`);
}

export async function deleteRestaurant(restaurantId: number) {
  await db.query("DELETE FROM restaurant WHERE restaurant_id = ?", [restaurantId]);

  revalidatePath("/admin/restaurants");
}

export async function createRestaurant(formData: FormData) {
  const restaurant_name = formData.get("restaurant_name") as string;
  const address = formData.get("address") as string;
  const phone = formData.get("phone") as string;
  const email = formData.get("email") as string;
  const description = formData.get("description") as string;
  const image_url = formData.get("image_url") as string;

  await db.query(
    `INSERT INTO restaurant (restaurant_name, address, phone, email, description, image_url) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [restaurant_name, address, phone, email, description, image_url]
  );

  revalidatePath("/admin/restaurants");
}

export async function addMenu(restaurantId: number, formData: FormData) {
  const item_name = formData.get("item_name") as string;
  const rawCategoryId = formData.get("category_id") as string;
  const category_id = rawCategoryId ? Number(rawCategoryId) : null;
  const description = formData.get("description") as string;
  const price = Number(formData.get("price"));
  const available = Number(formData.get("available"));
  const image_url = (formData.get("image_url") as string) || null;

  await db.query(
    `INSERT INTO menu_item (restaurant_id, category_id, item_name, description, price, available, image_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [restaurantId, category_id, item_name, description, price, available, image_url]
  );

  revalidatePath(`/admin/restaurants/${restaurantId}`);
}
export async function updateMenu(
  menuItemId: number,
  restaurantId: number,
  formData: FormData
) {
  const item_name = formData.get("item_name") as string;
  const rawCategoryId = formData.get("category_id") as string;
  const category_id = rawCategoryId ? Number(rawCategoryId) : null;
  const description = formData.get("description") as string;
  const price = Number(formData.get("price"));
  const available = Number(formData.get("available"));
  const image_url = (formData.get("image_url") as string) || null;
try{
  await db.query(
    `UPDATE menu_item 
     SET category_id =?, item_name = ?, description =?, price = ?, available = ?, image_url = ?
     WHERE menu_item_id = ?`,
    [category_id, item_name, description, price, available, image_url, menuItemId]
  );

  revalidatePath(`/admin/restaurants/${restaurantId}`);
  return { success: true, message: "Menu item updated successfully" };
}catch (error:any) {
  return { success: false, message: error.message || "An error occurred while updating the menu item" };
}
}
export async function deleteMenu(menu_item_id: number, restaurant_id: number) {
  await db.query("DELETE FROM menu_item WHERE menu_item_id = ?", [menu_item_id]);
  revalidatePath(`/admin/restaurants/${restaurant_id}`);
}