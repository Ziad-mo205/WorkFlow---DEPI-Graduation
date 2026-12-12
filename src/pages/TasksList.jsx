import { useState } from "react";
import Swal from "sweetalert2";
import TasksToolbar from "../components/tasks/TasksToolbar";
import TasksTable from "../components/tasks/TasksTable";
import TaskFormModal from "../components/tasks/TaskFormModal";
import { useAuth } from "../context/AuthContext";
import { useTasks } from "../context/TasksContext";
import useCan from "../hooks/useCan";
import { btnOutline } from "../styles/ui";

const emptyBox =
  "rounded-xl border border-dashed border-gray-300 bg-base-100 py-20 text-center";

const TasksList = () => {
  const { user } = useAuth();
  const can = useCan();
  const {
    tasks,
    projects,
    users,
    loading,
    error,
    reload,
    addTask,
    editTask,
    deleteTask,
  } = useTasks();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [assignee, setAssignee] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const canCreate = can("task:create");
  const canEdit = can("task:update");

  const scoped = canEdit
    ? tasks
    : tasks.filter((task) => task.assignee === user.name);
  const assignees = [...new Set(scoped.map((task) => task.assignee))];

  const run = async (action, failTitle) => {
    try {
      await action();
    } catch (err) {
      Swal.fire(failTitle, err.message || "Please try again.", "error");
    }
  };

  const handleClearFilters = () => {
    setStatus("");
    setPriority("");
    setAssignee("");
  };

  const handleOpenCreate = () => {
    if (projects.length === 0) {
      Swal.fire(
        "No projects found",
        "Create a project first before adding tasks.",
        "info",
      );
      return;
    }
    setIsModalOpen(true);
  };

  const query = search.toLowerCase();
  const filteredTasks = scoped.filter(
    (task) =>
      (task.title.toLowerCase().includes(query) ||
        task.code.toLowerCase().includes(query) ||
        task.project.toLowerCase().includes(query)) &&
      (!status || task.status === status) &&
      (!priority || task.priority === priority) &&
      (!assignee || task.assignee === assignee),
  );

  return (
    <div>
      <TasksToolbar
        search={search}
        onSearchChange={setSearch}
        status={status}
        onStatusChange={setStatus}
        priority={priority}
        onPriorityChange={setPriority}
        assignee={assignee}
        onAssigneeChange={setAssignee}
        assignees={assignees}
        onClearFilters={handleClearFilters}
        onCreateClick={handleOpenCreate}
        canManage={canCreate}
      />

      <div className="mt-6">
        {loading ? (
          <div className={emptyBox} role="status">
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-brand border-t-transparent motion-reduce:animate-none"
            />
            <p className="text-sm text-gray-500">Loading tasks...</p>
          </div>
        ) : error ? (
          <div className={emptyBox}>
            <h3 className="text-lg font-semibold text-red-600">
              Couldn't load tasks
            </h3>
            <p className="mt-2 text-gray-500">{error}</p>
            <button
              type="button"
              onClick={reload}
              className={`${btnOutline} mt-4 px-4 py-2`}
            >
              Try again
            </button>
          </div>
        ) : scoped.length === 0 ? (
          <div className={emptyBox}>
            <h3 className="text-lg font-semibold text-gray-800">
              No tasks yet
            </h3>
            <p className="mt-2 text-gray-500">
              {canCreate
                ? 'Click "Create Task" to add your first task.'
                : "No tasks are assigned to you yet."}
            </p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className={emptyBox}>
            <h3 className="text-lg font-semibold text-gray-800">
              No matching tasks
            </h3>
            <p className="mt-2 text-gray-500">
              Try a different search or filter.
            </p>
          </div>
        ) : (
          <TasksTable
            tasks={filteredTasks}
            canManage={canEdit}
            onEdit={setEditingTask}
            onDelete={(id) => run(() => deleteTask(id), "Couldn't delete task")}
          />
        )}
      </div>

      {isModalOpen && (
        <TaskFormModal
          title="Create Task"
          submitLabel="Create Task"
          projects={projects}
          members={users}
          onClose={() => setIsModalOpen(false)}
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
};

export default TasksList;
