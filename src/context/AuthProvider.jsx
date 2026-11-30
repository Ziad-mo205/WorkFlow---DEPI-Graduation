import { useState } from "react";
import { useLocation } from "react-router-dom";
import { REQUIRE_LOGIN } from "../config/auth";
import { getInitials } from "../utils/initials";
import { roleFromPath } from "../utils/paths";
import { AuthContext } from "./AuthContext";

const USERS_KEY = "workflow-users";
const SESSION_KEY = "workflow-session";

const COLORS = [
  "bg-indigo-600",
  "bg-emerald-600",
  "bg-pink-600",
  "bg-amber-600",
  "bg-sky-600",
  "bg-violet-600",
];
const defaultPrefs = {
  taskAlerts: true,
  deadlineAlerts: true,
  leaveAlerts: true,
};

const makeAvatar = (name) => {
  const initials = getInitials(name);
  return {
    initials,
    bgColor: COLORS[(initials.charCodeAt(0) || 0) % COLORS.length],
  };
};

const omitPassword = (account) => {
  const publicUser = { ...account };
  delete publicUser.password;
  return publicUser;
};

const demoUsers = [
  {
    id: 1,
    name: "Nour Hassan",
    email: "admin@workflow.com",
    password: "Admin1234",
    role: "Admin",
    jobTitle: "System Administrator",
    department: "IT",
  },
  {
    id: 2,
    name: "Omar Khaled",
    email: "manager@workflow.com",
    password: "Manager1234",
    role: "Manager",
    jobTitle: "Project Manager",
    department: "Delivery",
  },
  {
    id: 3,
    name: "Sara Mostafa",
    email: "employee@workflow.com",
    password: "Employee1234",
    role: "Employee",
    jobTitle: "Frontend Developer",
    department: "Engineering",
  },
].map((u) => ({
  phone: "",
  language: "English",
  timeZone: "Africa/Cairo",
  prefs: defaultPrefs,
  avatar: makeAvatar(u.name),
  ...u,
}));

const read = (storage, key, fallback) => {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const write = (storage, key, value) => {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // المتصفح مانع التخزين
  }
};

const clearSession = () => {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // المتصفح مانع التخزين
  }
};

function AuthProvider({ children }) {
  const { pathname } = useLocation();
  const [users, setUsers] = useState(() =>
    read(localStorage, USERS_KEY, demoUsers),
  );
  const [sessionId, setSessionId] = useState(
    () =>
      read(localStorage, SESSION_KEY, null) ??
      read(sessionStorage, SESSION_KEY, null),
  );
  const [justAuthenticated, setJustAuthenticated] = useState(false);

  const previewAccount = demoUsers.find(
    (u) => u.role === roleFromPath(pathname),
  );
  const activeId = REQUIRE_LOGIN ? sessionId : previewAccount.id;

  const found =
    users.find((u) => u.id === activeId) ??
    (REQUIRE_LOGIN ? undefined : previewAccount);
  const user = found ? omitPassword(found) : null;

  const saveUsers = (next) => {
    setUsers(next);
    write(localStorage, USERS_KEY, next);
  };

  const startSession = (id, remember) => {
    clearSession();
    write(remember ? localStorage : sessionStorage, SESSION_KEY, id);
    setSessionId(id);
    setJustAuthenticated(true);
  };

  const login = ({ email, password }, remember = false) => {
    const match = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!match || match.password !== password) {
      return { ok: false, error: "Incorrect email or password." };
    }
    startSession(match.id, remember);
    return { ok: true };
  };

  const signup = ({ name, email, password, jobTitle, department }) => {
    if (
      users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())
    ) {
      return {
        ok: false,
        field: "email",
        error: "An account with this email already exists.",
      };
    }
    const created = {
      id: Date.now(),
      name: name.trim(),
      email: email.trim(),
      password,
      role: "Employee",
      jobTitle: jobTitle.trim(),
      department,
      phone: "",
      language: "English",
      timeZone: "Africa/Cairo",
      prefs: defaultPrefs,
      avatar: makeAvatar(name),
    };
    saveUsers([...users, created]);
    startSession(created.id, true);
    return { ok: true };
  };

  const logout = () => {
    clearSession();
    setSessionId(null);
    setJustAuthenticated(false);
  };

  const updateUser = (patch) => {
    const taken =
      patch.email &&
      users.some(
        (u) =>
          u.id !== activeId &&
          u.email.toLowerCase() === patch.email.trim().toLowerCase(),
      );
    if (taken) {
      return {
        ok: false,
        field: "email",
        error: "Another account already uses this email.",
      };
    }

    saveUsers(
      users.map((u) =>
        u.id === activeId
          ? {
              ...u,
              ...patch,
              ...(patch.name ? { avatar: makeAvatar(patch.name) } : {}),
            }
          : u,
      ),
    );
    return { ok: true };
  };

  const changePassword = (current, next) => {
    if (!found || found.password !== current) {
      return {
        ok: false,
        field: "currentPassword",
        error: "Your current password is incorrect.",
      };
    }
    saveUsers(
      users.map((u) => (u.id === activeId ? { ...u, password: next } : u)),
    );
    return { ok: true };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        justAuthenticated,
        login,
        signup,
        logout,
        updateUser,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
