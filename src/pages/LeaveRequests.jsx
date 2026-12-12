import { useCallback, useEffect, useState } from "react";
import { FiPlus } from "react-icons/fi";
import Swal from "sweetalert2";
import client from "../api/client";
import { useAuth } from "../context/AuthContext";
import LeaveRequestsTable from "../components/leave/LeaveRequestsTable";
import RequestLeaveModal from "../components/leave/RequestLeaveModal";
import RejectLeaveModal from "../components/leave/RejectLeaveModal";

const CANDIDATE_BASES = [
  "/api/leaves",
  "/leaves",
  "/api/leave-requests",
  "/leave-requests",
];

const AVATAR_COLORS = [
  "bg-indigo-600",
  "bg-emerald-500",
  "bg-pink-500",
  "bg-amber-500",
  "bg-sky-500",
];

const EMPLOYEE_INITIAL_REQUESTS = [
  {
    id: 1,
    employee: "Sara Mostafa",
    avatar: { initials: "SM", bgColor: "bg-indigo-600" },
    leaveType: "Annual leave",
    startDate: "Nov 22",
    endDate: "Nov 29",
    submitted: "Nov 9",
    status: "Pending",
  },
  {
    id: 2,
    employee: "Sara Mostafa",
    avatar: { initials: "SM", bgColor: "bg-indigo-600" },
    leaveType: "Sick leave",
    startDate: "Jun 12",
    endDate: "Jun 12",
    submitted: "Jun 11",
    status: "Approved",
  },
  {
    id: 3,
    employee: "Sara Mostafa",
    avatar: { initials: "SM", bgColor: "bg-indigo-600" },
    leaveType: "Annual leave",
    startDate: "Aug 4",
    endDate: "Aug 8",
    submitted: "Jul 20",
    status: "Approved",
  },
  {
    id: 4,
    employee: "Sara Mostafa",
    avatar: { initials: "SM", bgColor: "bg-indigo-600" },
    leaveType: "Emergency",
    startDate: "Mar 2",
    endDate: "Mar 2",
    submitted: "Mar 2",
    status: "Rejected",
  },
];

const TEAM_INITIAL_REQUESTS = [
  {
    id: 101,
    employee: "Mona Adel",
    avatar: { initials: "MA", bgColor: "bg-pink-500" },
    leaveType: "Sick leave",
    startDate: "Nov 3",
    endDate: "Nov 5",
    submitted: "Nov 2",
    status: "Approved",
  },
  {
    id: 102,
    employee: "Laila Tarek",
    avatar: { initials: "LT", bgColor: "bg-amber-500" },
    leaveType: "Annual leave",
    startDate: "Nov 22",
    endDate: "Nov 29",
    submitted: "Nov 9",
    status: "Pending",
  },
  {
    id: 103,
    employee: "Sara Mostafa",
    avatar: { initials: "SM", bgColor: "bg-indigo-600" },
    leaveType: "Emergency",
    startDate: "Nov 16",
    endDate: "Nov 16",
    submitted: "Nov 10",
    status: "Pending",
  },
  {
    id: 104,
    employee: "Ahmed Youssef",
    avatar: { initials: "AY", bgColor: "bg-emerald-500" },
    leaveType: "Annual leave",
    startDate: "Dec 1",
    endDate: "Dec 5",
    submitted: "Nov 7",
    status: "Rejected",
  },
  {
    id: 105,
    employee: "Rana Fathy",
    avatar: { initials: "RF", bgColor: "bg-sky-500" },
    leaveType: "Sick leave",
    startDate: "Nov 12",
    endDate: "Nov 13",
    submitted: "Nov 11",
    status: "Pending",
  },
];

const isMongoObjectId = (val) => /^[0-9a-fA-F]{24}$/.test(String(val || ""));

const showAlert = (options) => {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  return Swal.fire({
    customClass: { container: "z-[9999]" },
    ...options,
  });
};

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatShortDate = (value, fallback = "Today") => {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const normalizeStatus = (status) => {
  const raw = String(status || "Pending").toLowerCase();
  if (raw === "approved" || raw === "approve") return "Approved";
  if (raw === "rejected" || raw === "reject" || raw === "declined")
    return "Rejected";
  return "Pending";
};

const normalizeLeaveRequest = (item, fallbackUser) => {
  const id = item._id || item.id;
  const employeeObj =
    typeof item.employee === "object" && item.employee !== null
      ? item.employee
      : typeof item.user === "object" && item.user !== null
        ? item.user
        : null;

  const employeeName =
    employeeObj?.name ||
    (typeof item.employee === "string" ? item.employee : "") ||
    item.employeeName ||
    fallbackUser?.name ||
    "Employee";

  const initials =
    employeeObj?.avatar?.initials ||
    item.avatar?.initials ||
    getInitials(employeeName);
  const bgColor =
    employeeObj?.avatar?.bgColor ||
    item.avatar?.bgColor ||
    AVATAR_COLORS[initials.charCodeAt(0) % AVATAR_COLORS.length];

  return {
    ...item,
    id,
    _id: id,
    employee: employeeName,
    avatar: { initials, bgColor },
    leaveType: item.leaveType || item.type || "Annual leave",
    startDate: formatShortDate(item.startDate, ""),
    endDate: formatShortDate(item.endDate, ""),
    submitted: formatShortDate(item.createdAt || item.submitted, "Today"),
    status: normalizeStatus(item.status),
  };
};

const extractLeavesArray = (resData) => {
  if (Array.isArray(resData?.data)) return resData.data;
  if (Array.isArray(resData?.data?.items)) return resData.data.items;
  if (Array.isArray(resData?.data?.leaves)) return resData.data.leaves;
  if (Array.isArray(resData?.data?.requests)) return resData.data.requests;
  if (Array.isArray(resData)) return resData;
  return [];
};

const extractSingleLeave = (resData) =>
  resData?.data?.leave || resData?.data?.request || resData?.data || resData;

const extractErrorMessage = (err, fallback) => {
  const details = err?.response?.data?.errors;
  if (Array.isArray(details) && details.length > 0) {
    const msgs = details
      .map((item) =>
        item?.message || item?.msg || (typeof item === "string" ? item : ""),
      )
      .filter(Boolean);
    if (msgs.length > 0) return msgs.join(" · ");
  }
  return err?.response?.data?.message || err?.message || fallback;
};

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

const requestLeavesApi = async ({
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

const getLeaveTypeCandidates = (label = "") => {
  const clean = String(label).trim();
  const lower = clean.toLowerCase();

  if (lower.includes("annual")) {
    return [
      "annual",
      "Annual",
      "Annual leave",
      "annual_leave",
      "annual-leave",
    ];
  }
  if (lower.includes("sick")) {
    return ["sick", "Sick", "Sick leave", "sick_leave", "sick-leave"];
  }
  if (lower.includes("emergency")) {
    return [
      "emergency",
      "Emergency",
      "Emergency leave",
      "emergency_leave",
      "emergency-leave",
    ];
  }
  return [clean, lower];
};

const LeaveRequests = ({
  currentUser: propUser = {
    name: "Omar Khaled",
    role: "Manager",
    avatar: { initials: "OK", bgColor: "bg-indigo-600" },
  },
}) => {
  const { user: authUser, token } = useAuth();
  const currentUser = authUser || propUser;

  const isReviewer =
    currentUser?.role === "Manager" || currentUser?.role === "Admin";

  const [requests, setRequests] = useState(
    isReviewer ? TEAM_INITIAL_REQUESTS : EMPLOYEE_INITIAL_REQUESTS,
  );
  const [activeTab, setActiveTab] = useState(isReviewer ? "Pending" : "All");
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [rejectingItem, setRejectingItem] = useState(null);

  const fetchLeaves = useCallback(async () => {
    const activeToken = getStoredToken(token);
    if (!activeToken) return;

    try {
      const res = await requestLeavesApi({ method: "GET", token: activeToken });
      const rawList = extractLeavesArray(res?.data);
      if (rawList.length > 0 || Array.isArray(res?.data?.data)) {
        setRequests(
          rawList.map((item) => normalizeLeaveRequest(item, currentUser)),
        );
      }
    } catch {
      setRequests((prev) =>
        prev.length > 0
          ? prev
          : isReviewer
            ? TEAM_INITIAL_REQUESTS
            : EMPLOYEE_INITIAL_REQUESTS,
      );
    }
  }, [token, currentUser, isReviewer]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const pendingCount = requests.filter((r) => r.status === "Pending").length;
  const approvedCount =
    (isReviewer ? 14 : 2) +
    requests.filter(
      (r) => r.status === "Approved" && ![2, 3, 101].includes(r.id),
    ).length;
  const rejectedCount =
    (isReviewer ? 3 : 1) +
    requests.filter((r) => r.status === "Rejected" && ![4, 104].includes(r.id))
      .length;

  const filteredRequests = requests.filter((item) => {
    if (!isReviewer) return true;
    if (activeTab === "Pending") return item.status === "Pending";
    if (activeTab === "History") return item.status !== "Pending";
    return true;
  });

  const handleAddRequest = async (newReq) => {
    const activeToken = getStoredToken(token);

    if (!activeToken) {
      setRequests((prev) => [newReq, ...prev]);
      setIsRequestModalOpen(false);
      showAlert({
        title: "Request submitted!",
        text: "Your leave request has been sent for review.",
        icon: "success",
        timer: 1400,
        showConfirmButton: false,
      });
      return true;
    }

    const candidates = getLeaveTypeCandidates(newReq.leaveType);
    let lastErr = null;

    for (const candidateType of candidates) {
      try {
        const payload = {
          leaveType: candidateType,
          type: candidateType,
          startDate: newReq.rawStartDate || newReq.startDate,
          endDate: newReq.rawEndDate || newReq.endDate,
          reason: newReq.reason || "",
        };

        const res = await requestLeavesApi({
          method: "POST",
          body: payload,
          token: activeToken,
        });

        const savedRaw = extractSingleLeave(res?.data);
        const savedItem = normalizeLeaveRequest(
          {
            ...newReq,
            ...savedRaw,
            leaveType:
              savedRaw?.leaveType || savedRaw?.type || newReq.leaveType,
          },
          currentUser,
        );

        setRequests((prev) => [savedItem, ...prev]);
        setIsRequestModalOpen(false);
        showAlert({
          title: "Request submitted!",
          text: "Your leave request has been sent for review.",
          icon: "success",
          timer: 1400,
          showConfirmButton: false,
        });
        return true;
      } catch (err) {
        lastErr = err;
        const msg = String(
          err?.response?.data?.message || err?.message || "",
        ).toLowerCase();
        if (!msg.includes("invalid leave type")) {
          break;
        }
      }
    }

    setIsRequestModalOpen(false);
    showAlert({
      title: "Submission failed",
      text: extractErrorMessage(lastErr, "Could not submit leave request."),
      icon: "error",
    });
    return false;
  };

  const handleApprove = async (id) => {
    const targetId = id?._id || id?.id || id;
    const activeToken = getStoredToken(token);

    if (!activeToken || !isMongoObjectId(targetId)) {
      setRequests((prev) =>
        prev.map((item) =>
          item.id === targetId || item._id === targetId
            ? { ...item, status: "Approved" }
            : item,
        ),
      );
      showAlert({
        title: "Approved",
        icon: "success",
        timer: 1100,
        showConfirmButton: false,
      });
      return;
    }

    try {
      const res = await requestLeavesApi({
        suffix: `${targetId}/review`,
        method: "PATCH",
        body: { decision: "approved", status: "Approved", action: "approve" },
        token: activeToken,
      });

      const updatedRaw = extractSingleLeave(res?.data);
      setRequests((prev) =>
        prev.map((item) =>
          item.id === targetId || item._id === targetId
            ? normalizeLeaveRequest(
                {
                  ...item,
                  ...updatedRaw,
                  status: updatedRaw?.status || "Approved",
                },
                currentUser,
              )
            : item,
        ),
      );

      showAlert({
        title: "Approved",
        icon: "success",
        timer: 1100,
        showConfirmButton: false,
      });
    } catch (err) {
      showAlert({
        title: "Action failed",
        text: extractErrorMessage(err, "Could not approve leave request."),
        icon: "error",
      });
    }
  };

  const handleConfirmReject = async (id, reason) => {
    const targetId = id?._id || id?.id || id;
    const activeToken = getStoredToken(token);

    if (!activeToken || !isMongoObjectId(targetId)) {
      setRequests((prev) =>
        prev.map((item) =>
          item.id === targetId || item._id === targetId
            ? { ...item, status: "Rejected", rejectionReason: reason }
            : item,
        ),
      );
      setRejectingItem(null);
      showAlert({
        title: "Request rejected",
        icon: "info",
        timer: 1200,
        showConfirmButton: false,
      });
      return true;
    }

    try {
      const res = await requestLeavesApi({
        suffix: `${targetId}/review`,
        method: "PATCH",
        body: {
          decision: "rejected",
          status: "Rejected",
          action: "reject",
          reason,
          rejectionReason: reason,
        },
        token: activeToken,
      });

      const updatedRaw = extractSingleLeave(res?.data);
      setRequests((prev) =>
        prev.map((item) =>
          item.id === targetId || item._id === targetId
            ? normalizeLeaveRequest(
                {
                  ...item,
                  ...updatedRaw,
                  status: updatedRaw?.status || "Rejected",
                  rejectionReason: reason,
                },
                currentUser,
              )
            : item,
        ),
      );

      setRejectingItem(null);
      showAlert({
        title: "Request rejected",
        icon: "info",
        timer: 1200,
        showConfirmButton: false,
      });
      return true;
    } catch (err) {
      setRejectingItem(null);
      showAlert({
        title: "Action failed",
        text: extractErrorMessage(err, "Could not reject leave request."),
        icon: "error",
      });
      return false;
    }
  };

  const handleCancelRequest = async (id) => {
    const targetId = id?._id || id?.id || id;
    const activeToken = getStoredToken(token);

    if (!activeToken || !isMongoObjectId(targetId)) {
      setRequests((prev) =>
        prev.filter((item) => item.id !== targetId && item._id !== targetId),
      );
      return true;
    }

    try {
      await requestLeavesApi({
        suffix: targetId,
        method: "DELETE",
        token: activeToken,
      });
      setRequests((prev) =>
        prev.filter((item) => item.id !== targetId && item._id !== targetId),
      );
      return true;
    } catch (err) {
      showAlert({
        title: "Cancel failed",
        text: extractErrorMessage(err, "Could not cancel leave request."),
        icon: "error",
      });
      return false;
    }
  };

  return (
    <div className="text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isReviewer
              ? "Review and manage team leave requests"
              : "Your balance and request history"}
          </p>

          <button
            type="button"
            onClick={() => setIsRequestModalOpen(true)}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <FiPlus className="h-4 w-4" />
            Request Leave
          </button>
        </div>

        {/* Summary Cards */}
        {isReviewer ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-base-100 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Pending
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
                {pendingCount}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Awaiting your review
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-base-100 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Approved
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {approvedCount}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                This year
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-base-100 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Rejected
              </p>
              <p className="mt-2 text-2xl font-bold text-red-600 dark:text-red-400">
                {rejectedCount}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                This year
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-base-100 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Annual Leave
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                14 days
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                of 21 remaining
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-base-100 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Sick Leave
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                8 days
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                of 10 remaining
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-base-100 p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Pending Requests
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
                {pendingCount}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Waiting for approval
              </p>
            </div>
          </div>
        )}

        {/* Filter Tabs (Reviewer) */}
        {isReviewer && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-base-100 p-1 dark:border-slate-800 dark:bg-slate-900">
            {["Pending", "All", "History"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        )}

        {/* Table / Mobile Cards */}
        <LeaveRequestsTable
          requests={filteredRequests}
          isReviewer={isReviewer}
          onApprove={handleApprove}
          onOpenReject={(item) => setRejectingItem(item)}
          onCancelRequest={handleCancelRequest}
        />

        {/* Request Leave Modal */}
        <RequestLeaveModal
          key={isRequestModalOpen ? "req-open" : "req-closed"}
          isOpen={isRequestModalOpen}
          onClose={() => setIsRequestModalOpen(false)}
          onSubmitRequest={handleAddRequest}
          currentUser={currentUser}
        />

        {/* Reject Reason Modal */}
        <RejectLeaveModal
          key={rejectingItem ? `reject-${rejectingItem.id}` : "reject-closed"}
          request={rejectingItem}
          onClose={() => setRejectingItem(null)}
          onConfirmReject={handleConfirmReject}
        />
      </div>
    </div>
  );
};

export default LeaveRequests;