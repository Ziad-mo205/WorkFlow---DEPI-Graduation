import { useAuth } from "../context/AuthContext";

export default function useCan() {
  const { user } = useAuth();
  return (permission) => Boolean(user?.permissions?.includes(permission));
}
