import { useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import { FiPlus, FiEye, FiEdit2, FiTrash2 } from "react-icons/fi";
import Avatar from "../components/tasks/Avatar";
import CreateProjectModal from "../components/projects/CreateProjectModal";
import TaskFormModal from "../components/tasks/TaskFormModal";
import { useAuth } from "../context/AuthContext";
import { useTasks } from "../context/TasksContext";
import useCan from "../hooks/useCan";
import useManagerDashboard from "../hooks/useManagerDashboard";
import useRoleBase from "../hooks/useRoleBase";
import confirmDeleteTask from "../utils/confirmDeleteTask";
import { formatToday, getGreeting } from "../utils/dateText";
import { formatDate, isOverdue, priorityStyles } from "../data/tasks";
import {
  focusRing,
  btnPrimary,
  btnOutline,
  pillBase,
  pillActive,
  pillIdle,
} from "../styles/ui";

const statusStyles = {
  "To Do": "bg-gray-100 text-gray-700",
  "In Progress":
    "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  Review: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  Completed:
    "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
};

const roleStyles = {
  Admin:
    "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  Manager: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  Employee:
    "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
};

const cardClass = "rounded-xl border border-gray-200 bg-base-100 shadow-sm";

const linkClass = `text-sm font-semibold text-brand-fg transition-colors hover:text-brand-fg-hover hover:underline active:text-brand-fg-hover ${focusRing}`;

const iconBtn = `flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors ${focusRing}`;
const iconView = `${iconBtn} border-gray-200 bg-base-100 text-gray-700 hover:border-gray-300 hover:bg-gray-100 active:bg-gray-200`;
const iconEdit = `${iconBtn} border-brand-border bg-base-100 text-brand-fg hover:border-brand hover:bg-brand-soft active:bg-brand-soft-hover`;
const iconDelete = `${iconBtn} border-red-200 bg-red-50 text-red-500 hover:border-red-300 hover:bg-red-100 active:bg-red-200 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400 dark:hover:border-red-400/50 dark:hover:bg-red-500/20 dark:active:bg-red-500/30`;

const byNewest = (a, b) =>
  String(b.createdAt).localeCompare(String(a.createdAt));

function PriorityBadge({ value }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${priorityStyles[value]}`}
    >
      {value}
    </span>
  );
}

function StatusBadge({ value }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[value]}`}
    >
      {value}
    </span>
  );
}

function TaskActions({ task, base, canEdit, canDelete, onEdit, onDelete }) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <Link
        to={`${base}/tasks/${task.code}`}
        aria-label={`View ${task.title}`}
        className={iconView}
      >
        <FiEye size={15} />
      </Link>
      {canEdit && (
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          className={iconEdit}
        >
          <FiEdit2 size={15} />
        </button>
      )}
      {canDelete && (
        <button
          type="button"
          onClick={() => onDelete(task)}
          aria-label={`Delete ${task.title}`}
          className={iconDelete}
        >
          <FiTrash2 size={15} />
        </button>
      )}
    </div>
  );
}

function ManagerDashboard() {
  const { user } = useAuth();
  const can = useCan();
  const base = useRoleBase();
  const {
    tasks,
    projects,
    users,
    loading: tasksLoading,
    error: tasksError,
    reload,
    addTask,
    editTask,
    deleteTask,
  } = useTasks();
  const { data, error, refresh } = useManagerDashboard();

  const [filter, setFilter] = useState("all");
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const canCreateProject = can("project:create");
  const canCreateTask = can("task:create");
  const canEditTask = can("task:update");
  const canDeleteTask = can("task:delete");

  const pillClass = (name) =>
    `${pillBase} ${filter === name ? pillActive : pillIdle}`;

  const run = async (action, failTitle) => {
    try {
      await action();
      refresh();
    } catch (err) {
      Swal.fire(failTitle, err.message || "Please try again.", "error");
    }
  };

  const handleDelete = async (task) => {
    if (await confirmDeleteTask(task)) {
      run(() => deleteTask(task.id), "Couldn't delete task");
    }
  };

  const sorted = [...tasks].sort(byNewest);
  const shown = (
    filter === "overdue" ? sorted.filter(isOverdue) : sorted
  ).slice(0, 6);
  const totalTasks = data?.tasks.total ?? tasks.length;
  const overdueCount = data?.tasks.overdue ?? tasks.filter(isOverdue).length;

  const stats = data?.stats;
  const change = stats?.completedChangePercent;
  const cards = [
    {
      label: "Active Projects",
      value: stats?.activeProjects,
      note: stats ? `${stats.projectsDueThisMonth} due this month` : "Loading…",
      valueColor: "text-gray-900",
    },
    {
      label: "Open Tasks",
      value: stats?.openTasks,
      note: stats ? `${stats.tasksDueThisWeek} due this week` : "Loading…",
      valueColor: "text-gray-900",
    },
    {
      label: "Completed This Week",
      value: stats?.completedThisWeek,
      note: !stats
        ? "Loading…"
        : change === null
          ? "No data for last week"
          : `${change > 0 ? "+" : ""}${change}% vs last week`,
      valueColor: "text-green-600 dark:text-green-400",
    },
    {
      label: "Overdue",
      value: stats?.overdue,
      note: !stats
        ? "Loading…"
        : stats.overdue > 0
          ? "Needs attention"
          : "All caught up",
      valueColor:
        stats?.overdue > 0 ? "text-red-600 dark:text-red-400" : "text-gray-900",
    },
  ];

  const employees = data?.employees.items ?? [];

  const taskMessage = tasksLoading
    ? "Loading tasks…"
    : tasksError
      ? tasksError
      : shown.length === 0
        ? filter === "overdue"
          ? "No overdue tasks."
          : "No tasks yet."
        : "";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold leading-tight text-gray-900">
            {getGreeting()}, {(data?.managerName || user.name).split(" ")[0]}
          </h1>
          <p className="text-sm text-gray-500">{formatToday()}</p>
        </div>
        {canCreateProject && (
          <div>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setIsProjectModalOpen(true)}
              className={`${btnPrimary} px-4 py-2`}
            >
              <FiPlus size={16} strokeWidth={3} />
              New Project
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          <span>Couldn’t load the dashboard numbers: {error}</span>
          <button
            type="button"
            onClick={refresh}
            className={`${btnOutline} px-3 py-1.5`}
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, valueColor, note }) => (
          <div key={label} className={`${cardClass} px-3 py-3.5 sm:px-4`}>
            <p className="text-[13px] leading-5 text-gray-500">{label}</p>
            <p className={`text-2xl font-bold leading-8 ${valueColor}`}>
              {value ?? "—"}
            </p>
            <p className="text-sm leading-5 text-gray-500">{note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className={`${cardClass} min-w-0 p-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="mr-1 text-lg font-bold text-gray-900">Tasks</h2>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={pillClass("all")}
              >
                All {totalTasks}
              </button>
              <button
                type="button"
                onClick={() => setFilter("overdue")}
                className={pillClass("overdue")}
              >
                Overdue {overdueCount}
              </button>
            </div>
            <div className="flex items-center gap-4">
              <Link to={`${base}/tasks`} className={linkClass}>
                View all →
              </Link>
              {canCreateTask && (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setIsTaskModalOpen(true)}
                  className={`${btnPrimary} px-4 py-2.5`}
                >
                  <FiPlus size={16} strokeWidth={3} />
                  Add new task
                </button>
              )}
            </div>
          </div>

          {taskMessage ? (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3 py-10 text-center text-sm text-gray-500">
              <p role="status">{taskMessage}</p>
              {tasksError && (
                <button
                  type="button"
                  onClick={reload}
                  className={`${btnOutline} px-3 py-1.5`}
                >
                  Try again
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mt-3 hidden overflow-x-auto md:block">
                <table className="w-full min-w-150 text-left">
                  <thead>
                    <tr className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      <th className="pb-2 pr-2 font-semibold">Task</th>
                      <th className="px-2 pb-2 font-semibold">Assignee</th>
                      <th className="px-2 pb-2 text-center font-semibold">
                        Priority
                      </th>
                      <th className="px-2 pb-2 text-center font-semibold">
                        Status
                      </th>
                      <th className="px-2 pb-2 font-semibold">Due</th>
                      <th className="pb-2 pl-2 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((task) => (
                      <tr key={task.id} className="border-t border-gray-100">
                        <td className="py-2.5 pr-2">
                          <p className="text-[15px] font-semibold leading-tight text-gray-900">
                            {task.title}
                          </p>
                          <p className="font-mono text-xs leading-tight text-gray-500">
                            {task.code} · {task.project}
                          </p>
                        </td>
                        <td className="px-2 py-2.5">
                          <div className="flex items-center gap-2">
                            <Avatar name={task.assignee} />
                            <span className="text-[15px] font-semibold text-gray-900">
                              {task.assignee}
                            </span>
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <PriorityBadge value={task.priority} />
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <StatusBadge value={task.status} />
                        </td>
                        <td
                          className={`whitespace-nowrap px-2 py-2.5 text-sm ${
                            isOverdue(task)
                              ? "font-medium text-red-600 dark:text-red-400"
                              : "text-gray-500"
                          }`}
                        >
                          {formatDate(task.dueDate)}
                        </td>
                        <td className="py-2.5 pl-2">
                          <div className="flex justify-end">
                            <TaskActions
                              task={task}
                              base={base}
                              canEdit={canEditTask}
                              canDelete={canDeleteTask}
                              onEdit={setEditingTask}
                              onDelete={handleDelete}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="mt-3 divide-y divide-gray-100 md:hidden">
                {shown.map((task) => (
                  <li
                    key={task.id}
                    className="flex flex-col gap-3 py-3 min-[420px]:flex-row min-[420px]:items-start min-[420px]:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold leading-snug text-gray-900">
                        {task.title}
                      </p>
                      <p className="font-mono text-xs text-gray-500">
                        {task.code} · {task.project}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <PriorityBadge value={task.priority} />
                        <StatusBadge value={task.status} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-500">
                        <Avatar name={task.assignee} />
                        <span className="font-semibold text-gray-900">
                          {task.assignee}
                        </span>
                        <span>· Due {formatDate(task.dueDate)}</span>
                      </div>
                    </div>
                    <TaskActions
                      task={task}
                      base={base}
                      canEdit={canEditTask}
                      canDelete={canDeleteTask}
                      onEdit={setEditingTask}
                      onDelete={handleDelete}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className={`${cardClass} min-w-0 p-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="mr-1 text-lg font-bold text-gray-900">
                Employees
              </h2>
              <span className="rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-sm font-medium text-brand-fg">
                {data?.employees.total ?? "—"} total
              </span>
            </div>
            <Link to={`${base}/employees`} className={`shrink-0 ${linkClass}`}>
              View all →
            </Link>
          </div>

          <div className="mt-3">
            <div className="flex items-center gap-2 pb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
              <span className="flex-1">Employee</span>
              <span className="hidden w-24 text-center min-[400px]:block">
                Role
              </span>
              <span className="w-8 text-center">View</span>
            </div>

            {employees.length === 0 && (
              <p className="border-t border-gray-100 py-6 text-center text-sm text-gray-500">
                {data ? "No employees yet." : "Loading…"}
              </p>
            )}

            {employees.map((person) => (
              <div
                key={person.id}
                className="flex items-center gap-2 border-t border-gray-100 py-2.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Avatar name={person.name} />
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold leading-tight text-gray-900">
                      {person.name}
                    </p>
                    <p className="truncate text-xs leading-tight text-gray-500">
                      {person.jobTitle}
                    </p>
                    <span
                      className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold min-[400px]:hidden ${roleStyles[person.role]}`}
                    >
                      {person.role}
                    </span>
                  </div>
                </div>
                <span className="hidden w-24 text-center min-[400px]:block">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${roleStyles[person.role]}`}
                  >
                    {person.role}
                  </span>
                </span>
                <Link
                  to={`${base}/employees`}
                  aria-label={`View ${person.name}`}
                  className={iconView}
                >
                  <FiEye size={15} />
                </Link>
              </div>
            ))}

            <p className="mt-3 text-sm text-gray-500">
              View only. Role changes are done by an Admin.
            </p>
          </div>
        </section>
      </div>

      {isProjectModalOpen && (
        <CreateProjectModal
          users={users}
          onClose={() => setIsProjectModalOpen(false)}
          onSave={() => {
            reload();
            refresh();
          }}
        />
      )}

      {isTaskModalOpen && (
        <TaskFormModal
          title="Create Task"
          submitLabel="Create Task"
          projects={projects}
          members={users}
          onClose={() => setIsTaskModalOpen(false)}
          onSave={(values) =>
            run(() => addTask(values), "Couldn't create task")
          }
        />
      )}

      {editingTask && (
        <TaskFormModal
          title="Edit Task"
          submitLabel="Save changes"
          task={editingTask}
          projects={projects}
          members={users}
          onClose={() => setEditingTask(null)}
          onSave={(values) =>
            run(() => editTask(editingTask.id, values), "Couldn't update task")
          }
        />
      )}
    </div>
  );
}

export default ManagerDashboard;
