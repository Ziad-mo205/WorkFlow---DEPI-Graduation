import { useCallback, useEffect, useState } from "react";
import { fetchManagerDashboard } from "../services/dashboard";

export default function useManagerDashboard() {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchManagerDashboard()
      .then((data) => {
        if (!cancelled) setState({ data, error: "", loading: false });
      })
      .catch((err) => {
        if (!cancelled)
          setState((prev) => ({
            data: prev.data,
            error: err.message,
            loading: false,
          }));
      });
    return () => {
      cancelled = true;
    };
  }, [version]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, refresh };
}
