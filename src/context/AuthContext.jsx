import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../api/client";

const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("user");
    }
  }, [user]);

  async function login(email, password) {
    setLoading(true);
    setMessage("");
    try {
      const result = await apiRequest("/auth/login", {
        method: "POST",
        body: { email, password },
      });

      const receivedToken = result?.data?.token;
      const receivedUser = result?.data?.user;

      if (!receivedToken) {
        throw new Error("Token was not returned by the server.");
      }

      setToken(receivedToken);
      setUser(receivedUser || null);
      return { ok: true, user: receivedUser };
    } catch (error) {
      const msg = error.message || "Invalid email or password.";
      setMessage(msg);
      return { ok: false, message: msg };
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    setToken("");
    setUser(null);
    setMessage("");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        token,
        login,
        logout,
        message,
        setMessage,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;