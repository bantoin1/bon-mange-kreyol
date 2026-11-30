"use client";

type DeleteButtonProps = {
  onDelete: () => Promise<{ error: string | null } | void>;
  message?: string;
};

export default function DeleteButton({
  onDelete,
  message = "Are you sure you want to delete this?",
}: DeleteButtonProps) {
  async function handleDelete() {
    const ok = confirm(message);
    if (!ok) return;

    const result = await onDelete();
    if (result?.error) {
      alert(result.error);
    } else {
      alert("Deleted successfully!");
    }
  }

  return (
    <button
      onClick={handleDelete}
      className="bg-red-600 text-white px-3 py-1 rounded"
    >
      Delete
    </button>
  );
}