import { useState } from 'react';
import { FiX, FiUpload } from 'react-icons/fi';

const LEAVE_TYPES = [
  { value: 'Annual', label: 'Annual leave', remaining: 14, total: 21, workingDays: 6 },
  { value: 'Sick', label: 'Sick leave', remaining: 8, total: 10, workingDays: 2 },
  { value: 'Emergency', label: 'Emergency', remaining: 2, total: 3, workingDays: 1 },
  { value: 'Unpaid', label: 'Unpaid leave', remaining: 30, total: 30, workingDays: 1 },
];

const toDateInputValue = (dateObj = new Date()) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const RequestLeaveModal = ({ isOpen, onClose, onSubmitRequest }) => {
  const todayStr = toDateInputValue(new Date());
  const [type, setType] = useState('Annual');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [reason, setReason] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  if (!isOpen) return null;

  const currentTypeMeta =
    LEAVE_TYPES.find((item) => item.value === type) || LEAVE_TYPES[0];

  const startObj = startDate ? new Date(`${startDate}T00:00:00`) : null;
  const endObj = endDate ? new Date(`${endDate}T00:00:00`) : null;
  const validRange =
    startObj &&
    endObj &&
    !Number.isNaN(startObj.getTime()) &&
    !Number.isNaN(endObj.getTime()) &&
    endObj >= startObj;

  const calculatedDays = validRange
    ? Math.floor((endObj - startObj) / (1000 * 60 * 60 * 24)) + 1
    : 0;

  const remainingAfter =
    type === 'Unpaid'
      ? currentTypeMeta.remaining
      : Math.max(0, currentTypeMeta.remaining - calculatedDays);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim() || !validRange) return;

    onSubmitRequest({
      type,
      startDate,
      endDate,
      reason: reason.trim(),
      attachmentName,
    });

    setReason('');
    setAttachmentName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Request leave
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Your manager will review the request.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Leave Type */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Leave type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500"
            >
              {LEAVE_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {/* Dates */}
          <div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Start date
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  End date
                </label>
                <input
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500"
                />
              </div>
            </div>

            {!validRange && (
              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                End date must be on or after start date.
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <span>
                Total:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {calculatedDays} {calculatedDays === 1 ? 'day' : 'days'}
                </strong>
              </span>
              <span>
                Remaining after request:{' '}
                <strong className="text-indigo-600 dark:text-indigo-400">
                  {remainingAfter} days
                </strong>
              </span>
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Reason
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Family event in Alexandria."
              className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 outline-none transition focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500"
            />
          </div>

          {/* Attachment */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Attach a document (optional)
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-600 transition hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-300">
              <span className="truncate">
                {attachmentName || 'No file selected'}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200">
                <FiUpload className="h-3.5 w-3.5" />
                browse
              </span>
              <input
                type="file"
                className="hidden"
                onChange={(e) =>
                  setAttachmentName(e.target.files?.[0]?.name || '')
                }
              />
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!validRange}
              className="cursor-pointer rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Submit request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RequestLeaveModal;