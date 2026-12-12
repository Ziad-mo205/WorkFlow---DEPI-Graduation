import { useCallback, useEffect, useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import Swal from 'sweetalert2';
import AnnouncementCard from '../components/announcements/AnnouncementCard';
import AnnouncementDetails from '../components/announcements/AnnouncementDetails';
import CreateAnnouncementModal from '../components/announcements/CreateAnnouncementModal';
import client from '../api/client';

const CANDIDATE_BASES = ['/announcements', '/api/announcements'];

const AVATAR_COLORS = [
  'bg-indigo-600',
  'bg-emerald-500',
  'bg-pink-500',
  'bg-amber-500',
  'bg-sky-500',
];

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatShortDate = (value) => {
  if (!value) return 'Today';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

const formatFullDate = (value) => {
  if (!value) {
    return new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const normalizeAnnouncement = (item) => {
  const id = item._id || item.id;
  const authorObj =
    typeof item.author === 'object' && item.author !== null ? item.author : null;
  const authorName = authorObj?.name || item.author || 'Admin';
  const initials =
    authorObj?.avatar?.initials ||
    item.avatar?.initials ||
    getInitials(authorName);
  const bgColor =
    authorObj?.avatar?.bgColor ||
    item.avatar?.bgColor ||
    AVATAR_COLORS[initials.charCodeAt(0) % AVATAR_COLORS.length];

  const department = item.department || 'All';
  const audience =
    item.audience || (department === 'All' ? 'All employees' : department);
  const textContent = item.content || '';

  return {
    ...item,
    id,
    _id: id,
    title: item.title || '',
    department,
    audience,
    category: item.category || (department === 'All' ? 'HR' : department),
    author: authorName,
    avatar: { initials, bgColor },
    date: formatShortDate(item.createdAt || item.date),
    fullDate: formatFullDate(item.createdAt || item.fullDate),
    isImportant: Boolean(item.isImportant),
    excerpt:
      item.excerpt ||
      textContent.slice(0, 110) + (textContent.length > 110 ? '...' : ''),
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

const extractErrorMessage = (err, fallback) =>
  err?.response?.data?.errors?.[0]?.message ||
  err?.response?.data?.message ||
  err?.message ||
  fallback;

const buildUrlWithParams = (baseUrl, suffix = '', params) => {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanSuffix = suffix ? `/${String(suffix).replace(/^\/+/, '')}` : '';
  const queryString = params
    ? `?${new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
      ).toString()}`
    : '';
  return `${cleanBase}${cleanSuffix}${queryString}`;
};

const invokeClient = async (fullUrl, { method = 'GET', body, params } = {}) => {
  if (typeof client === 'function') {
    const res = await client(fullUrl, {
      method,
      ...(body !== undefined ? { body } : {}),
    });
    return res?.data !== undefined ? res : { data: res };
  }

  const lowerMethod = method.toLowerCase();
  if (typeof client?.[lowerMethod] === 'function') {
    if (lowerMethod === 'get' || lowerMethod === 'delete') {
      return client[lowerMethod](fullUrl, { params });
    }
    return client[lowerMethod](fullUrl, body);
  }

  throw new Error('Unsupported API client export in src/api/client');
};

const isNotFoundError = (err) => {
  const status = err?.response?.status || err?.status;
  const msg = String(
    err?.response?.data?.message || err?.message || ''
  ).toLowerCase();
  return status === 404 || msg.includes('not found');
};

const requestAnnouncementsApi = async ({
  suffix = '',
  method = 'GET',
  body,
  params,
} = {}) => {
  let lastError = null;
  for (const base of CANDIDATE_BASES) {
    const fullUrl = buildUrlWithParams(base, suffix, params);
    try {
      return await invokeClient(fullUrl, { method, body, params });
    } catch (err) {
      lastError = err;
      if (!isNotFoundError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
};

const Announcements = ({
  currentUser = {
    name: 'Nour Hassan',
    role: 'Admin',
    avatar: { initials: 'NH', bgColor: 'bg-indigo-600' },
  },
}) => {
  const [announcements, setAnnouncements] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [mobileShowDetails, setMobileShowDetails] = useState(false);

  const canCreate =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager';

  const fetchAnnouncements = useCallback(async (preferredId = null) => {
    setLoading(true);
    try {
      const response = await requestAnnouncementsApi({
        params: { limit: 100 },
      });
      const list = extractAnnouncementsArray(response.data).map(
        normalizeAnnouncement
      );
      setAnnouncements(list);
      setSelectedId((prev) => {
        if (preferredId && list.some((i) => i.id === preferredId)) {
          return preferredId;
        }
        if (prev && list.some((i) => i.id === prev)) {
          return prev;
        }
        return list[0]?.id || null;
      });
    } catch (err) {
      Swal.fire({
        title: 'Failed to load announcements',
        text: extractErrorMessage(err, 'Could not fetch announcements.'),
        icon: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const selectedAnnouncement =
    announcements.find((item) => item.id === selectedId) || null;

  const handleSelect = (item) => {
    setSelectedId(item.id);
    setMobileShowDetails(true);
  };

  const handleSaveAnnouncement = async (formPayload) => {
    const targetId =
      formPayload._id || formPayload.id || editingItem?._id || editingItem?.id;
    const payload = {
      title: formPayload.title,
      content: formPayload.content,
      isImportant: Boolean(formPayload.isImportant),
      department: formPayload.department || 'All',
    };

    try {
      let savedId = targetId;
      if (targetId) {
        const res = await requestAnnouncementsApi({
          suffix: targetId,
          method: 'PATCH',
          body: payload,
        });
        const updated = normalizeAnnouncement(res.data?.data || res.data || {});
        savedId = updated.id || targetId;
      } else {
        const res = await requestAnnouncementsApi({
          method: 'POST',
          body: payload,
        });
        const created = normalizeAnnouncement(res.data?.data || res.data || {});
        savedId = created.id || null;
      }

      setEditingItem(null);
      await fetchAnnouncements(savedId);
      Swal.fire({
        title: targetId ? 'Announcement updated' : 'Announcement published',
        icon: 'success',
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        title: 'Save failed',
        text: extractErrorMessage(err, 'Could not save announcement.'),
        icon: 'error',
      });
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    const targetId = id?._id || id?.id || id;
    if (!targetId) return;

    try {
      await requestAnnouncementsApi({
        suffix: targetId,
        method: 'DELETE',
      });
      if (selectedId === targetId) {
        setMobileShowDetails(false);
      }
      await fetchAnnouncements(selectedId === targetId ? null : selectedId);
      Swal.fire({
        title: 'Announcement deleted',
        icon: 'success',
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        title: 'Delete failed',
        text: extractErrorMessage(err, 'Could not delete announcement.'),
        icon: 'error',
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
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Announcements
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Company news and updates
          </p>
        </div>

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

      {/* Master-Detail Split Layout */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Loading announcements...
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No announcements yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left List */}
          <div
            className={`space-y-3 lg:col-span-5 ${
              mobileShowDetails ? 'hidden lg:block' : 'block'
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

          {/* Right Detail Panel */}
          <div
            className={`lg:col-span-7 ${
              mobileShowDetails ? 'block' : 'hidden lg:block'
            }`}
          >
            <AnnouncementDetails
              announcement={selectedAnnouncement}
              userRole={currentUser?.role}
              onBack={() => setMobileShowDetails(false)}
              onEdit={handleOpenEdit}
              onDelete={handleDeleteAnnouncement}
            />
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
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