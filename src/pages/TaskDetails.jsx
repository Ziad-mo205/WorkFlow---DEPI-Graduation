import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import { FormError, SelectField, TextField } from "../components/ui/fields";
import { useTasks } from "../context/TasksContext";
import useCan from "../hooks/useCan";
import useForm from "../hooks/useForm";
import useRoleBase from "../hooks/useRoleBase";
import { priorities, priorityStyles, statuses } from "../data/tasks";
import confirmDeleteTask from "../utils/confirmDeleteTask";
import { required } from "../utils/validation";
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

const btnDangerOutline = `${btnBase} border border-red-300 text-red-600 hover:bg-red-50 active:bg-red-100 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/15 dark:active:bg-red-500/25`;

const editSchema = {
  assignee: [required("Choose who is responsible for this task.")],
  dueDate: [required("Pick a due date.")],
};

function TaskDetailsForm({ task }) {
  const navigate = useNavigate();
  const base = useRoleBase();
  const can = useCan();
  const { users, editTask, deleteTask } = useTasks();
  const [saving, setSaving] = useState(false);

  const canEdit = can("task:update");
  const canDelete = can("task:delete");
  const assigneeOptions = [
    ...new Set([task.assignee, ...users.map((u) => u.name)]),
  ];

  const form = useForm({
    initialValues: {
      assignee: task.assignee,
      dueDate: task.dueDate,
      status: task.status,
      priority: task.priority,
    },
    schema: canEdit ? editSchema : {},
  });

  const goBack = () =>
    window.history.length > 1 ? navigate(-1) : navigate(`${base}/tasks`);

  const save = form.handleSubmit(async (values) => {
    if (saving) return;
    setSaving(true);
    try {
      await editTask(task.id, values);
      goBack();
    } catch (err) {
      if (err.errors?.length) {
        err.errors.forEach(({ field, message }) =>
          form.setError(field, message),
        );
      } else {
        form.setError("form", err.message);
      }
    } finally {
      setSaving(false);
    }
  });

  const handleDelete = async () => {
    if (!(await confirmDeleteTask(task))) return;
    try {
      await deleteTask(task.id);
      navigate(`${base}/tasks`, { replace: true });
    } catch (err) {
      Swal.fire(
        "Couldn't delete task",
        err.message || "Please try again.",
        "error",
      );
    }
  };

  const { status, priority } = form.values;

  return (
    <div className="mx-auto max-w-3xl">
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-sm text-gray-500">
        <Link
          to={`${base}/tasks`}
          className="transition-colors hover:text-brand-fg"
        >
          Tasks
        </Link>
        <span>/</span>
        <span className="font-mono text-gray-700">{task.code}</span>
      </nav>

      <form
        noValidate
        onSubmit={save}
        className="rounded-xl border border-gray-200 bg-base-100 p-5 shadow-sm sm:p-6"
      >
        <p className="font-mono text-sm text-gray-500">
          {task.code} · {task.project}
        </p>
        <h1 className="mt-1 wrap-break-word text-xl font-bold text-gray-900">
          {task.title}
        </h1>

        <div className="mt-3 flex flex-wrap gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status] ?? statusStyles["To Do"]}`}
          >
            {status}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${priorityStyles[priority]}`}
          >
            {priority}
          </span>
        </div>

        <div className="mt-6 space-y-4">
          <FormError message={form.errors.form} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label="Assignee"
              required={canEdit}
              disabled={!canEdit}
              options={assigneeOptions}
              {...form.field("assignee")}
            />
            <TextField
              label="Due date"
              required={canEdit}
              type="date"
              disabled={!canEdit}
              {...form.field("dueDate")}
            />
            <SelectField
              label="Status"
              disabled={!canEdit}
              options={statusNames}
              {...form.field("status")}
            />
            <SelectField
              label="Priority"
              disabled={!canEdit}
              options={priorities}
              {...form.field("priority")}
            />
          </div>
          {!canEdit && (
            <p className="text-sm text-gray-500">
              Only a Manager or an Admin can edit this task.
            </p>
          )}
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
            {task.checklist.map((item) => (
              <label
                key={item.id}
                className="flex items-center gap-2 py-3 text-sm text-gray-700"
              >
                <input
                  type="checkbox"
                  checked={item.completed}
                  disabled
                  readOnly
                  className="h-4 w-4 accent-indigo-600"
                />
                <span
                  className={item.completed ? "text-gray-400 line-through" : ""}
                >
                  {item.title}
                </span>
              </label>
            ))}
            {task.checklist.length === 0 && (
              <p className="py-2 text-sm text-gray-400">No checklist items.</p>
            )}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="mb-3 font-bold text-gray-900">Comments</h2>
          <div className="space-y-3">
            {task.comments.map((comment) => (
              <div key={comment.id} className="flex gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-500 text-xs font-bold text-white">
                  {comment.author.slice(0, 2).toUpperCase()}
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
            {task.comments.length === 0 && (
              <p className="text-sm text-gray-400">No comments yet.</p>
            )}
          </div>
        </section>

        <div className="mt-8 flex flex-wrap justify-end gap-2">
          {canDelete && (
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
            {canEdit ? "Cancel" : "Back"}
          </button>
          {canEdit && (
            <button
              type="submit"
              disabled={saving}
              className={`${btnPrimary} px-4 py-2.5`}
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function TaskDetails() {
  const { taskId } = useParams();
  const { tasks, loading, error } = useTasks();
  const base = useRoleBase();

  if (loading) {
    return (
      <p role="status" className="p-6 text-center text-sm text-gray-500">
        Loading task...
      </p>
    );
  }

  const task = tasks.find((t) => t.code === taskId || String(t.id) === taskId);

  if (!task) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-dashed border-gray-300 bg-base-100 px-6 py-14 text-center">
        <h1 className="text-lg font-semibold text-gray-900">Task not found</h1>
        <p className="mt-2 text-sm text-gray-500">
          {error || "It may have been deleted, or it isn’t available to you."}
        </p>
        <Link to={`${base}/tasks`} className={`${btnPrimary} mt-5 px-4 py-2.5`}>
          Back to tasks
        </Link>
      </div>
    );
  }

  return <TaskDetailsForm key={task.id} task={task} />;
}

export default TaskDetails;
