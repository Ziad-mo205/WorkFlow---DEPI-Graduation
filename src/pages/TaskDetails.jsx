import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTasks } from "../context/TasksContext";
import { currentUser } from "../data/currentUser";
import { priorities, priorityStyles, statuses } from "../data/tasks";
import confirmDeleteTask from "../utils/confirmDeleteTask";
import { btnBase, btnOutline, btnPrimary } from "../styles/ui";

const statusNames = statuses.map((s) => s.name);

const statusStyles = {
  "To Do": "bg-gray-100 text-gray-600",
  "In Progress":
    "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  Review: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  Completed:
    "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
};

const fieldClass =
  "block w-full min-w-0 rounded-lg border border-gray-300 bg-base-100 px-3 py-2.5 text-sm text-gray-900 transition-colors hover:border-gray-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-border disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "mb-1.5 block text-sm font-semibold text-gray-700";

const btnDangerOutline = `${btnBase} border border-red-300 text-red-600 hover:bg-red-50 active:bg-red-100 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/15 dark:active:bg-red-500/25`;

function TaskDetailsForm({ task }) {
  const navigate = useNavigate();
  const { editTask, deleteTask } = useTasks();

  const canManage =
    currentUser.role === "Manager" || currentUser.role === "Admin";

  const [form, setForm] = useState(() => ({
    assignee: task.assignee || "",
    dueDate: task.dueDate?.slice(0, 10) || "",
    status: task.status || "To Do",
    priority: task.priority || "Medium",
    checklist: task.checklist || [],
  }));

  const comments = task.comments || [];

  const goBack = () =>
    window.history.length > 1 ? navigate(-1) : navigate("/tasks");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const toggleItem = (id) => {
    setForm((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      ),
    }));
  };

  const handleSave = () => {
    editTask(task.id, form);
    goBack();
  };

  const handleDelete = async () => {
    if (await confirmDeleteTask(task)) {
      deleteTask(task.id);
      navigate("/tasks", { replace: true });
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-sm text-gray-500">
        <Link to="/tasks" className="transition-colors hover:text-brand-fg">
          Tasks
        </Link>
        <span>/</span>
        <span className="font-mono text-gray-700">{task.code}</span>
      </nav>

      <div className="rounded-xl border border-gray-200 bg-base-100 p-5 shadow-sm sm:p-6">
        <p className="font-mono text-sm text-gray-500">
          {task.code} · {task.project}
        </p>
        <h1 className="mt-1 wrap-break-word text-xl font-bold text-gray-900">
          {task.title}
        </h1>

        <div className="mt-3 flex flex-wrap gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[form.status] ?? statusStyles["To Do"]}`}
          >
            {form.status}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${priorityStyles[form.priority]}`}
          >
            {form.priority}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="assignee" className={labelClass}>
              Assignee
            </label>
            <input
              id="assignee"
              name="assignee"
              type="text"
              value={form.assignee}
              onChange={handleChange}
              disabled={!canManage}
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="dueDate" className={labelClass}>
              Due date
            </label>
            <input
              id="dueDate"
              name="dueDate"
              type="date"
              value={form.dueDate}
              onChange={handleChange}
              disabled={!canManage}
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="status" className={labelClass}>
              Status
            </label>
            <select
              id="status"
              name="status"
              value={form.status}
              onChange={handleChange}
              className={fieldClass}
            >
              {statusNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="priority" className={labelClass}>
              Priority
            </label>
            <select
              id="priority"
              name="priority"
              value={form.priority}
              onChange={handleChange}
              disabled={!canManage}
              className={fieldClass}
            >
              {priorities.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <section className="mt-6">
          <h2 className="mb-2 font-bold text-gray-900">Description</h2>
          <p className="text-sm leading-6 text-gray-500">
            {task.description || "No description available."}
          </p>
        </section>

        <section className="mt-6">
          <h2 className="mb-2 font-bold text-gray-900">Checklist</h2>
          <div className="divide-y divide-gray-100">
            {form.checklist.map((item) => (
              <label
                key={item.id}
                className="flex cursor-pointer items-center gap-2 py-3 text-sm text-gray-700"
              >
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => toggleItem(item.id)}
                  className="h-4 w-4 accent-indigo-600"
                />
                <span
                  className={item.completed ? "text-gray-400 line-through" : ""}
                >
                  {item.title}
                </span>
              </label>
            ))}
            {form.checklist.length === 0 && (
              <p className="py-2 text-sm text-gray-400">No checklist items.</p>
            )}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="mb-3 font-bold text-gray-900">Comments</h2>
          <div className="space-y-3">
            {comments.map((comment) => (
              <div key={comment.id} className="flex gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-500 text-xs font-bold text-white">
                  {comment.author?.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm text-gray-800">
                    <span className="font-semibold">{comment.author}</span>{" "}
                    {comment.text}
                  </p>
                  <p className="text-xs text-gray-400">{comment.time}</p>
                </div>
              </div>
            ))}
            {comments.length === 0 && (
              <p className="text-sm text-gray-400">No comments yet.</p>
            )}
          </div>
        </section>

        <div className="mt-8 flex flex-wrap justify-end gap-2">
          {canManage && (
            <button
              type="button"
              onClick={handleDelete}
              className={`${btnDangerOutline} mr-auto px-4 py-2.5`}
            >
              Delete
            </button>
          )}
          <button
            type="button"
            onClick={goBack}
            className={`${btnOutline} px-4 py-2.5`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className={`${btnPrimary} px-4 py-2.5`}
          >
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskDetails() {
  const { taskId } = useParams();
  const { tasks } = useTasks();

  const task = tasks.find((t) => t.code === taskId || String(t.id) === taskId);

  if (!task) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-dashed border-gray-300 bg-base-100 px-6 py-14 text-center">
        <h1 className="text-lg font-semibold text-gray-900">Task not found</h1>
        <p className="mt-2 text-sm text-gray-500">
          It may have been deleted, or the page was refreshed (tasks aren’t
          saved yet).
        </p>
        <Link to="/tasks" className={`${btnPrimary} mt-5 px-4 py-2.5`}>
          Back to tasks
        </Link>
      </div>
    );
  }

  return <TaskDetailsForm key={task.id} task={task} />;
}

export default TaskDetails;
