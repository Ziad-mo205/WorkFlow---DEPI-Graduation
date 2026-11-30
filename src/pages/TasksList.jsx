import { useState } from "react";
import TasksToolbar from "../components/tasks/TasksToolbar";
import TasksTable from "../components/tasks/TasksTable";
import CreateTaskModal from "../components/tasks/CreateTaskModal";
import EditTaskModal from "../components/tasks/EditTaskModal";
import { useAuth } from "../context/AuthContext";
import { useTasks } from "../context/TasksContext";

const emptyBox =
  "rounded-xl border border-dashed border-gray-300 bg-base-100 py-20 text-center";

const TasksList = () => {
  const { user } = useAuth();
  const { tasks, addTask, editTask, deleteTask } = useTasks();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [assignee, setAssignee] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const canManage = user.role !== "Employee";
  const scoped = canManage
    ? tasks
    : tasks.filter((task) => task.assignee === user.name);
  const assignees = [...new Set(scoped.map((task) => task.assignee))];

  const handleClearFilters = () => {
    setStatus("");
    setPriority("");
    setAssignee("");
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
        onCreateClick={() => setIsModalOpen(true)}
        canManage={canManage}
      />

      <div className="mt-6">
        {scoped.length === 0 ? (
          <div className={emptyBox}>
            <h3 className="text-lg font-semibold text-gray-800">
              No tasks yet
            </h3>
            <p className="mt-2 text-gray-500">
              {canManage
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
            canManage={canManage}
            onEdit={setEditingTask}
            onDelete={deleteTask}
          />
        )}
      </div>

      {isModalOpen && (
        <CreateTaskModal
          onClose={() => setIsModalOpen(false)}
          onSave={addTask}
        />
      )}

      {editingTask && (
        <EditTaskModal
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSave={editTask}
        />
      )}
    </div>
  );
};

export default TasksList;
