import { http } from "./http";

export async function fetchManagerDashboard() {
  return (await http.get("/dashboard/manager")).data;
}
