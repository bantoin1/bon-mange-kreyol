import { db } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export type CustomerRow = {
  customer_id: number;
  first_name: string;
  last_name: string;
  email: string;
  password: string | null; // bcrypt hash, not the real password
};

export async function findCustomerByEmail(email: string): Promise<CustomerRow | null> {
  const [rows] = await db.query<RowDataPacket[]>(
    "SELECT customer_id, first_name, last_name, email, password FROM customer WHERE email = ?",
    [email]
  );
  return (rows[0] as CustomerRow) ?? null;
}