import { http } from "./http";

const listOf = (res) => {
  const data = res?.data;
  if (Array.isArray(data)) return data;
  for (const key of ["items", "users", "projects", "docs", "results"]) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
};

const toOption = (item) => ({ id: item.id || item._id, name: item.name });
const valid = (item) => item.id && item.name;

export async function fetchProjects() {
  return listOf(await http.get("/projects"))
    .map(toOption)
    .filter(valid);
}

export async function fetchUsers() {
  const items = listOf(await http.get("/users?limit=100"));
  return items
    .filter((user) => user.status !== "Inactive")
    .map(toOption)
    .filter(valid);
}
