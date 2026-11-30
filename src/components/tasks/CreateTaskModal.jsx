import { useState, useRef } from "react";
import DatePicker from "../DatePicker"; // عدل المسار لو الملف في فولدر مختلف

const emptyForm = {
  title: "",
  project: "",
  assignee: "",
  priority: "Medium",
  status: "To Do",
  dueDate: "",
};

const CreateTaskModal = ({ onClose, onSave }) => {
  const [form, setForm] = useState(emptyForm);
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

    if (!form.title.trim()) {
      newErrors.title = "Task title is required";
    } else if (form.title.trim().length < 3) {
      newErrors.title = "Title must be at least 3 characters";
    }

    if (!form.project.trim()) {
      newErrors.project = "Project name is required";
    }

    if (!form.assignee.trim()) {
      newErrors.assignee = "Assignee is required";
    }

    if (!form.dueDate) {
      newErrors.dueDate = "Due date is required";
    } else if (form.dueDate < today) {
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
      id: Date.now(),
      title: form.title.trim(),
      project: form.project.trim(),
      assignee: form.assignee.trim(),
      priority: form.priority,
      status: form.status,
      dueDate: form.dueDate,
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
        <h2 className="text-xl font-bold text-gray-900">Create Task</h2>

        <div className="mt-4 space-y-4">
          <label className="block text-sm font-medium text-gray-700">
            Task Title
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              className={getInputClass("title")}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-400">{errors.title}</p>
            )}
          </label>

          <label className="block text-sm font-medium text-gray-700">
            Project
            <input
              name="project"
              value={form.project}
              onChange={handleChange}
              className={getInputClass("project")}
            />
            {errors.project && (
              <p className="mt-1 text-xs text-red-400">{errors.project}</p>
            )}
          </label>

          <label className="block text-sm font-medium text-gray-700">
            Assignee
            <input
              name="assignee"
              value={form.assignee}
              onChange={handleChange}
              className={getInputClass("assignee")}
            />
            {errors.assignee && (
              <p className="mt-1 text-xs text-red-400">{errors.assignee}</p>
            )}
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-gray-700">
              Priority
              <select
                name="priority"
                value={form.priority}
                onChange={handleChange}
                className={getInputClass("priority")}
              >
                <option>Urgent</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </label>

            <label className="block text-sm font-medium text-gray-700">
              Status
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className={getInputClass("status")}
              >
                <option>To Do</option>
                <option>In Progress</option>
                <option>Review</option>
                <option>Completed</option>
              </select>
            </label>
          </div>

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

export default CreateTaskModal;