"use client";
import { useTheme } from "next-themes";
export default function Settings() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold mb-4">Settings</h1>
      <label>Theme: </label>
      <select value={theme} onChange={(e) => setTheme(e.target.value)} className="border rounded p-2 bg-white dark:bg-zinc-800">
        <option value="light">Light</option>
        <option value="dark">Dark</option>
        <option value="system">System</option>
      </select>
    </div>
  );
}