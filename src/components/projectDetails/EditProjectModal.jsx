import { useState, useRef } from "react";
import DatePicker from "../DatePicker";

const EditProjectModal = ({ project, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: project.name || "",
    description: project.description || "",
    status: project.status || "Active",
    manager: project.manager || "",
    dueDate: project.dueDate || "",
  });
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);

  const today = new Date().toLocaleDateString("en-CA");

  const getInputClass = (fieldName) =>
    `mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors ${
      errors[fieldName]
        ? "border-red-300 focus:border-red-400"
        : "border-gray-300 focus:border-indigo-500"
    }`;

  const validate = () => {
    const newErrors = {};

    if (!form.name.trim()) {
      newErrors.name = "Project name is required";
    } else if (form.name.trim().length < 3) {
      newErrors.name = "Project name must be at least 3 characters";
    }

    if (!form.manager.trim()) {
      newErrors.manager = "Manager is required";
    }

    if (!form.dueDate) {
      newErrors.dueDate = "Due date is required";
    } else if (form.dueDate !== project.dueDate && form.dueDate < today) {
      newErrors.dueDate = "Due date cannot be in the past";
    }

    setErrors(newErrors);

    const firstErrorField = Object.keys(newErrors)[0];
    if (firstErrorField) {
      formRef.current?.querySelector(`[name="${firstErrorField}"]`)?.focus();
    }

    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });

    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validate()) return;

    onSave({
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      manager: form.manager.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-base-100 p-5 shadow-xl sm:p-6"
      >
        <h2 className="text-xl font-bold text-gray-900">Edit Project</h2>

        <div className="mt-4 space-y-4">
          <label className="block text-sm font-medium text-gray-700">
            Project Name
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              className={getInputClass("name")}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-400">{errors.name}</p>
            )}
          </label>

          <label className="block text-sm font-medium text-gray-700">
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              className={`${getInputClass("description")} resize-none`}
            />
          </label>

          <label className="block text-sm font-medium text-gray-700">
            Status
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              className={getInputClass("status")}
            >
              <option>Active</option>
              <option>On Hold</option>
              <option>Completed</option>
            </select>
          </label>

          <label className="block text-sm font-medium text-gray-700">
            Manager
            <input
              name="manager"
              value={form.manager}
              onChange={handleChange}
              className={getInputClass("manager")}
            />
            {errors.manager && (
              <p className="mt-1 text-xs text-red-400">{errors.manager}</p>
            )}
          </label>

          <div>
            <span className="mb-1 block text-sm font-medium text-gray-700">
              Due Date
            </span>
            <DatePicker
              name="dueDate"
              min={today}
              value={form.dueDate}
              onChange={handleChange}
              hasError={Boolean(errors.dueDate)}
              openUp
            />
            {errors.dueDate && (
              <p className="mt-1 text-xs text-red-400">{errors.dueDate}</p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProjectModal;