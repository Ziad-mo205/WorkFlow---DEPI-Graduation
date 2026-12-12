import { http, HttpError } from "./http";

const idOf = (value) =>
  value && typeof value === "object" ? value.id || value._id : value;
const nameOf = (value) =>
  value && typeof value === "object" ? value.name || "" : "";
const dateOnly = (value) => (value ? String(value).slice(0, 10) : "");
const listOf = (res) =>
  Array.isArray(res?.data) ? res.data : (res?.data?.items ?? []);

export function toTask(raw) {
  return {
    id: raw.id || raw._id,
    code: raw.code,
    title: raw.title,
    description: raw.description || "",
    project: nameOf(raw.project) || "Unknown project",
    projectId: idOf(raw.project),
    assignee: nameOf(raw.assignee) || "Unassigned",
    assigneeId: idOf(raw.assignee),
    priority: raw.priority,
    status: raw.status,
    dueDate: dateOnly(raw.dueDate),
    createdAt: raw.createdAt,
    checklist: (raw.checklist || []).map((item) => ({
      id: item.id || item._id,
      title: item.text ?? item.title ?? "",
      completed: Boolean(item.completed),
    })),
    comments: (raw.comments || []).map((comment) => ({
      id: comment.id || comment._id,
      author: nameOf(comment.user) || "Team member",
      text: comment.text,
      time: dateOnly(comment.createdAt),
    })),
  };
}

const pickId = (list, name, current) =>
  current && current.name === name
    ? current.id
    : list.find((item) => item.name === name)?.id;

const invalid = (field, message) =>
  new HttpError(message, 400, [{ field, message }]);

export function buildTaskPayload(
  values,
  { projects = [], users = [], current } = {},
) {
  const payload = {};
  for (const key of ["title", "description", "priority", "status", "dueDate"]) {
    if (values[key] !== undefined) payload[key] = values[key];
  }
  if (values.project !== undefined) {
    const id = pickId(
      projects,
      values.project,
      current && { name: current.project, id: current.projectId },
    );
    if (!id) throw invalid("project", "Choose a project from the list.");
    payload.project = id;
  }
  if (values.assignee !== undefined) {
    const id = pickId(
      users,
      values.assignee,
      current && { name: current.assignee, id: current.assigneeId },
    );
    if (!id) throw invalid("assignee", "Choose an assignee from the list.");
    payload.assignee = id;
  }
  return payload;
}

export async function fetchTasks() {
  return listOf(await http.get("/tasks")).map(toTask);
}

export async function createTask(payload) {
  return toTask((await http.post("/tasks", payload)).data);
}

export async function updateTask(id, payload) {
  return toTask((await http.patch(`/tasks/${id}`, payload)).data);
}

export async function deleteTask(id) {
  await http.delete(`/tasks/${id}`);
}
