export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export const btnBase = `inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors ${focusRing}`;

export const btnPrimary = `${btnBase} bg-brand text-white hover:bg-brand-hover active:bg-brand-active`;

export const btnOutline = `${btnBase} border border-gray-300 bg-base-100 text-gray-900 hover:border-brand hover:bg-brand-soft hover:text-brand-fg-fg active:bg-brand-soft-hover`;

export const btnDanger = `${btnBase} bg-red-600 text-white hover:bg-red-700 active:bg-red-800`;

export const pillBase = `cursor-pointer rounded-full border px-3.5 py-1 text-sm font-medium transition-colors ${focusRing}`;
export const pillActive = "border-brand-border bg-brand-soft text-brand-fg-fg";
export const pillIdle =
  "border-gray-300 bg-base-100 text-gray-700 hover:border-brand-border hover:bg-brand-soft hover:text-brand-fg-fg active:bg-brand-soft-hover";

export const iconBtnRound = `flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-base-100 text-lg text-gray-600 shadow-sm transition-colors hover:bg-gray-100 hover:text-gray-900 active:bg-gray-200 ${focusRing}`;
