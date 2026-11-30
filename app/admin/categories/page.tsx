import { db } from "@/lib/db";
import FormDialog from "@/components/Modal";
import { createCategory, updateCategory, deleteCategory } from "./action";
import DeleteButton from "@/components/DeleteButton";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

type Category = {
  category_id: number;
  category_name: string;
};

export default async function CategoriesPage() {
  const cookieStore = await cookies();
  const adminToken = cookieStore.get("admin_token");

  if (!adminToken) {
    redirect("/admin/login");
  }
  const [rows] = await db.query(
    "SELECT category_id, category_name FROM food_category ORDER BY category_id ASC"
  );
  const categories = rows as Category[];

  return (
    <main className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Categories</h1>
        <FormDialog
          buttonLabel="Add Category"
          fields={[
            {
              label: "Category Name",
              name: "category_name",
              type: "text",
            },
          ]}
          onSubmit={createCategory}
        />
      </div>

      <table className="w-full">
        <thead>
          <tr>
            <th className="p-2 text-left">ID</th>
            <th className="p-2 text-left">Category Name</th>
            <th className="p-2 text-left">Actions</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((cat) => (
            <tr key={cat.category_id}>
              <td className="p-2">{cat.category_id}</td>
              <td className="p-2">{cat.category_name}</td>
              <td className="p-2 flex gap-2">
                <FormDialog
                  buttonLabel="Edit"
                  fields={[
                    {
                      label: "Category Name",
                      name: "category_name",
                      type: "text",
                      defaultValue: cat.category_name,
                    },
                  ]}
                  onSubmit={updateCategory.bind(null, cat.category_id)}
                />

                <DeleteButton
                  onDelete={deleteCategory.bind(null, cat.category_id)}
                  message="Are you sure you want to delete this category?"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}