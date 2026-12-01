"use client";

import { useState } from "react";

type Field = {
  label: string;
  name: string;
  type: string;
  defaultValue?: string;
  options?: { label: string; value: string }[];
  step?: string;
  min?: string;
  required?: boolean;
  pattern?: "[0-9]{3}-[0-9]{3}-[0-9]{4}";
  placeholder?: string;
};

type FormDialogProps = {
  buttonLabel: string;
  fields: Field[];
  onSubmit: (formData: FormData) => Promise<any>;
};

export default function FormDialog({
  buttonLabel,
  fields,
  onSubmit,
}: FormDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  async function handleAction(formData: FormData) {
    const error = await onSubmit(formData);
    if(error?.success===false){
      alert(error.message);
    }
    else{
      alert("Form submitted successfully!");
      setIsOpen(false);
    }
    
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
      >
        {buttonLabel}
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">{buttonLabel}</h2>

            <form action={handleAction} className="space-y-4">
              {fields.map((field) => {
                const isSelect =
                  field.type === "select" || Boolean(field.options);

                return (
                  <div key={field.name}>
                    <label
                      htmlFor={field.name}
                      className="block text-sm font-medium mb-1"
                    >
                      {field.label}
                    </label>

                    {isSelect ? (
                      <select
                        id={field.name}
                        name={field.name}
                        defaultValue={field.defaultValue ?? ""}
                        className="w-full border rounded-lg px-3 py-2 bg-white dark:bg-gray-700"
                      >
                        <option value="">-- Select {field.label} --</option>
                        {field.options?.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={field.name}
                        name={field.name}
                        type={field.type}
                        defaultValue={field.defaultValue}
                        step={field.step}
                        min={field.min}
                        required={field.required}
                        pattern={field.pattern}
                        placeholder={field.placeholder}
                        className="w-full border rounded-lg px-3 py-2 dark:bg-gray-700"
                      />
                    )}
                  </div>
                );
              })}

              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-lg border"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}