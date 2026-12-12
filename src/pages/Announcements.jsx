import { useCallback, useEffect, useState } from "react";
import { FiPlus } from "react-icons/fi";
import Swal from "sweetalert2";
import client from "../api/client";
import { useAuth } from "../context/AuthContext";
import AnnouncementCard from "../components/announcements/AnnouncementCard";
import AnnouncementDetails from "../components/announcements/AnnouncementDetails";
import CreateAnnouncementModal from "../components/announcements/CreateAnnouncementModal";

const CANDIDATE_BASES = ["/announcements", "/api/announcements"];

const AVATAR_COLORS = [
  "bg-indigo-600",
  "bg-emerald-500",
  "bg-pink-500",
  "bg-amber-500",
  "bg-sky-500",
];

const INITIAL_ANNOUNCEMENTS = [
  {
    id: 1,
    _id: 1,
    title: "Office closed for National Day",
    department: "All",
    audience: "All employees",
    category: "HR",
    author: "Nour Hassan",
    avatar: { initials: "NH", bgColor: "bg-indigo-600" },
    date: "Nov 8",
    fullDate: "Nov 8, 2026",
    isImportant: true,
    excerpt:
      "The office will be closed on Dec 6 and reopen the following day. Remote work is optional.",
    content:
      "Dear team, the office will be closed on Sunday, Dec 6 for National Day and reopen on Monday.\nPlease make sure deadlines falling on that date are reassigned.",
  },
  {
    id: 2,
    _id: 2,
    title: "Q4 planning kickoff meeting",
    department: "Management",
    audience: "Management",
    category: "Management",
    author: "Omar Khaled",
    avatar: { initials: "AY", bgColor: "bg-emerald-500" },
    date: "Nov 6",
    fullDate: "Nov 6, 2026",
    isImportant: false,
    excerpt:
      "Join us Sunday at 10:00 to review quarterly goals and project priorities.",
    content:
      "Join us Sunday at 10:00 in the main meeting room (or via Google Meet) to review quarterly goals, sprint velocity, and upcoming project priorities for Q4.",
  },
  {
    id: 3,
    _id: 3,
    title: "New leave request process",
    department: "All",
    audience: "All employees",
    category: "HR",
    author: "Nour Hassan",
    avatar: { initials: "MA", bgColor: "bg-pink-500" },
    date: "Oct 20",
    fullDate: "Oct 20, 2026",
    isImportant: false,
    excerpt:
      "Leave requests are now submitted directly through WorkFlow and approved by your manager.",
    content:
      "Leave requests are now submitted directly through WorkFlow and approved by your manager. You can track your annual, sick, and emergency balances from the My Leave Requests tab.",
  },
];

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatShortDate = (value) => {
  if (!value) return "Today";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const formatFullDate = (value) => {
  if (!value) {
    return new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const normalizeAnnouncement = (item) => {
  const id = item._id || item.id;
  const authorObj =
    typeof item.author === "object" && item.author !== null ? item.author : null;
  const authorName = authorObj?.name || item.author || "Admin";
  const initials =
    authorObj?.avatar?.initials ||
    item.avatar?.initials ||
    getInitials(authorName);
  const bgColor =
    authorObj?.avatar?.bgColor ||
    item.avatar?.bgColor ||
    AVATAR_COLORS[initials.charCodeAt(0) % AVATAR_COLORS.length];

  const department = item.department || "All";
  const audience =
    item.audience || (department === "All" ? "All employees" : department);
  const textContent = item.content || "";

  return {
    ...item,
    id,
    _id: id,
    title: item.title || "",
    department,
    audience,
    category: item.category || (department === "All" ? "HR" : department),
    author: authorName,
    avatar: { initials, bgColor },
    date: formatShortDate(item.createdAt || item.date),
    fullDate: formatFullDate(item.createdAt || item.fullDate),
    isImportant: Boolean(item.isImportant),
    excerpt:
      item.excerpt ||
      textContent.slice(0, 110) + (textContent.length > 110 ? "..." : ""),
    content: textContent,
  };
};

const extractAnnouncementsArray = (resData) => {
  if (Array.isArray(resData?.data)) return resData.data;
  if (Array.isArray(resData?.data?.items)) return resData.data.items;
  if (Array.isArray(resData?.data?.announcements)) {
    return resData.data.announcements;
  }
  if (Array.isArray(resData)) return resData;
  return [];
};

const extractSingleAnnouncement = (resData) =>
  resData?.data?.announcement || resData?.data || resData;

const extractErrorMessage = (err, fallback) =>
  err?.response?.data?.errors?.[0]?.message ||
  err?.response?.data?.message ||
  err?.message ||
  fallback;

const buildUrlWithParams = (baseUrl, suffix = "", params) => {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanSuffix = suffix ? `/${String(suffix).replace(/^\/+/, "")}` : "";
  const queryString = params
    ? `?${new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null),
      ).toString()}`
    : "";
  return `${cleanBase}${cleanSuffix}${queryString}`;
};

const getStoredToken = (contextToken) =>
  contextToken ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token") ||
  "";

const invokeClient = async (
  fullUrl,
  { method = "GET", body, params, token } = {},
) => {
  const authToken = getStoredToken(token);

  if (typeof client === "function") {
    const res = await client(fullUrl, {
      method,
      ...(body !== undefined ? { body } : {}),
      ...(authToken ? { token: authToken } : {}),
    });
    return res?.data !== undefined ? res : { data: res };
  }

  const lowerMethod = method.toLowerCase();
  const config = {
    ...(params ? { params } : {}),
    ...(authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : {}),
  };

  if (typeof client?.[lowerMethod] === "function") {
    if (lowerMethod === "get" || lowerMethod === "delete") {
      return client[lowerMethod](fullUrl, config);
    }
    return client[lowerMethod](fullUrl, body, config);
  }

  throw new Error("Unsupported API client export in src/api/client");
};

const isNotFoundError = (err) => {
  const status = err?.response?.status || err?.status;
  const msg = String(
    err?.response?.data?.message || err?.message || "",
  ).toLowerCase();
  return status === 404 || msg.includes("not found");
};

const requestAnnouncementsApi = async ({
  suffix = "",
  method = "GET",
  body,
  params,
  token,
} = {}) => {
  let lastError = null;
  for (const base of CANDIDATE_BASES) {
    const fullUrl = buildUrlWithParams(base, suffix, params);
    try {
      return await invokeClient(fullUrl, { method, body, params, token });
    } catch (err) {
      lastError = err;
      if (!isNotFoundError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
};

const sortByImportant = (items) =>
  [...items].sort((a, b) => Number(b.isImportant) - Number(a.isImportant));

const Announcements = ({
  currentUser: propUser = {
    name: "Nour Hassan",
    role: "Admin",
    avatar: { initials: "NH", bgColor: "bg-indigo-600" },
  },
}) => {
  const { user: authUser, token } = useAuth();
  const currentUser = authUser || propUser;

  const [announcements, setAnnouncements] = useState(INITIAL_ANNOUNCEMENTS);
  const [selectedId, setSelectedId] = useState(
    INITIAL_ANNOUNCEMENTS[0]?.id || null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [mobileShowDetails, setMobileShowDetails] = useState(false);

  const canCreate =
    currentUser?.role === "Admin" || currentUser?.role === "Manager";
  const selectedAnnouncement =
    announcements.find((item) => item.id === selectedId) || null;

  const fetchAnnouncements = useCallback(
    async (preferredId = null) => {
      setIsLoading(true);
      try {
        const res = await requestAnnouncementsApi({ method: "GET", token });
        const rawList = extractAnnouncementsArray(res?.data);
        const normalized = sortByImportant(rawList.map(normalizeAnnouncement));
        setAnnouncements(normalized);
        setSelectedId((prev) => {
          const candidate = preferredId ?? prev;
          if (candidate && normalized.some((item) => item.id === candidate)) {
            return candidate;
          }
          return normalized[0]?.id ?? null;
        });
      } catch {
        setAnnouncements((prev) =>
          prev.length > 0 ? prev : sortByImportant(INITIAL_ANNOUNCEMENTS),
        );
      } finally {
        setIsLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const handleSelect = (item) => {
    setSelectedId(item.id);
    setMobileShowDetails(true);
  };

  const handleSaveAnnouncement = async (formPayload) => {
    const activeToken = getStoredToken(token);
    if (!activeToken) {
      Swal.fire({
        title: "Not logged in",
        text: "Please log in first so your announcement can be saved to the server.",
        icon: "warning",
      });
      return false;
    }

    const targetId =
      formPayload._id || formPayload.id || editingItem?._id || editingItem?.id;
    const isEditing = Boolean(editingItem?._id || editingItem?.id);

    const payload = {
      title: formPayload.title,
      content: formPayload.content,
      isImportant: Boolean(formPayload.isImportant),
      department: formPayload.department || "All",
    };

    try {
      const res = await requestAnnouncementsApi({
        suffix: isEditing ? targetId : "",
        method: isEditing ? "PATCH" : "POST",
        body: payload,
        token: activeToken,
      });
      const savedRaw = extractSingleAnnouncement(res?.data);
      const savedItem = normalizeAnnouncement({
        ...formPayload,
        ...savedRaw,
        id: savedRaw?._id || savedRaw?.id || targetId || formPayload.id,
        _id: savedRaw?._id || savedRaw?.id || targetId || formPayload._id,
      });

      setAnnouncements((prev) => {
        const exists = prev.some(
          (item) => item.id === savedItem.id || item._id === savedItem._id,
        );
        const updated = exists
          ? prev.map((item) =>
              item.id === savedItem.id || item._id === savedItem._id
                ? savedItem
                : item,
            )
          : [savedItem, ...prev];
        return sortByImportant(updated);
      });

      setSelectedId(savedItem.id);
      setEditingItem(null);

      Swal.fire({
        title: isEditing ? "Announcement updated" : "Announcement published",
        icon: "success",
        timer: 1200,
        showConfirmButton: false,
      });
      return true;
    } catch (err) {
      Swal.fire({
        title: "Save failed",
        text: extractErrorMessage(err, "Could not save announcement."),
        icon: "error",
      });
      return false;
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    const activeToken = getStoredToken(token);
    if (!activeToken) {
      Swal.fire({
        title: "Not logged in",
        text: "Please log in first to delete announcements.",
        icon: "warning",
      });
      return;
    }

    const targetId = id?._id || id?.id || id;
    if (!targetId) return;

    try {
      await requestAnnouncementsApi({
        suffix: targetId,
        method: "DELETE",
        token: activeToken,
      });
      if (selectedId === targetId) {
        setMobileShowDetails(false);
      }
      await fetchAnnouncements(selectedId === targetId ? null : selectedId);
      Swal.fire({
        title: "Announcement deleted",
        icon: "success",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        title: "Delete failed",
        text: extractErrorMessage(err, "Could not delete announcement."),
        icon: "error",
      });
    }
  };

  const handleOpenCreate = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Company news and updates
        </p>

        {canCreate && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <FiPlus className="h-4 w-4" />
            Create Announcement
          </button>
        )}
      </div>

      {isLoading && announcements.length === 0 ? (
        <p className="text-sm text-slate-500">Loading announcements...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div
            className={`space-y-3 lg:col-span-5 ${
              mobileShowDetails ? "hidden lg:block" : "block"
            }`}
          >
            {announcements.map((item) => (
              <AnnouncementCard
                key={item.id}
                announcement={item}
                isSelected={item.id === selectedId}
                onSelect={handleSelect}
              />
            ))}
          </div>

          <div
            className={`lg:col-span-7 ${
              mobileShowDetails ? "block" : "hidden lg:block"
            }`}
          >
            <AnnouncementDetails
              announcement={selectedAnnouncement}
              userRole={currentUser.role}
              onBack={() => setMobileShowDetails(false)}
              onEdit={handleOpenEdit}
              onDelete={handleDeleteAnnouncement}
            />
          </div>
        </div>
      )}

      <CreateAnnouncementModal
        key={editingItem ? `edit-${editingItem.id}` : `create-${isModalOpen}`}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveAnnouncement}
        initialData={editingItem}
        currentUser={currentUser}
      />
    </div>
  );
};

export default Announcements;