import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { onUnauthorized } from "../services/http";
import { fetchProjects, fetchUsers } from "../services/lookups";
import * as api from "../services/tasks";

const TasksContext = createContext(null);

async function loadAll(me) {
  const [tasksResult, projectsResult, usersResult] = await Promise.allSettled([
    api.fetchTasks(),
    fetchProjects(),
    me.mayListUsers ? fetchUsers() : Promise.resolve([]),
  ]);

  const users =
    usersResult.status === "fulfilled" ? [...usersResult.value] : [];
  if (!users.some((u) => u.id === me.id))
    users.push({ id: me.id, name: me.name });

  return {
    tasks: tasksResult.status === "fulfilled" ? tasksResult.value : [],
    projects: projectsResult.status === "fulfilled" ? projectsResult.value : [],
    users,
    error: tasksResult.status === "rejected" ? tasksResult.reason.message : "",
  };
}

function TasksProvider({ children }) {
  const { user, isAuthenticated, logout } = useAuth();
  const [data, setData] = useState({
    userId: null,
    tasks: [],
    projects: [],
    users: [],
    error: "",
  });
  const [version, setVersion] = useState(0);
  const logoutRef = useRef(logout);

  const userId = isAuthenticated ? user.id : null;
  const userName = user?.name;
  const mayListUsers =
    !user?.permissions || user.permissions.includes("user:list");
  const ready = data.userId === userId;
  const loading = Boolean(userId) && !ready;

  useEffect(() => {
    logoutRef.current = logout;
  });

  useEffect(() => {
    onUnauthorized(() => logoutRef.current());
  }, []);

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    loadAll({ id: userId, name: userName, mayListUsers }).then((result) => {
      if (!cancelled) setData({ userId, ...result });
    });
    return () => {
      cancelled = true;
    };
  }, [userId, userName, mayListUsers, version]);

  const lookups = { projects: data.projects, users: data.users };

  const addTask = async (values) => {
    const created = await api.createTask(api.buildTaskPayload(values, lookups));
    setData((prev) => ({ ...prev, tasks: [...prev.tasks, created] }));
    return created;
  };

  const editTask = async (id, values) => {
    const current = data.tasks.find((task) => task.id === id);
    const updated = await api.updateTask(
      id,
      api.buildTaskPayload(values, { ...lookups, current }),
    );
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => (task.id === id ? updated : task)),
    }));
    return updated;
  };

  const deleteTask = async (id) => {
    await api.deleteTask(id);
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== id),
    }));
  };

  const value = {
    tasks: ready ? data.tasks : [],
    projects: ready ? data.projects : [],
    users: ready ? data.users : [],
    loading,
    error: ready ? data.error : "",
    reload: () => setVersion((v) => v + 1),
    addTask,
    editTask,
    deleteTask,
  };

  return (
    <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
  );
}

export function useTasks() {
  const context = useContext(TasksContext);
  if (!context) throw new Error("useTasks must be used inside TasksProvider");
  return context;
}

export default TasksProvider;
