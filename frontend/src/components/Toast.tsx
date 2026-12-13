import { useEffect } from "react";

import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

export type ToastType =
  | "success"
  | "error"
  | "warning"
  | "info";

interface ToastProps {
  message: string;
  type?: ToastType;
  duration?: number;
  onClose: () => void;
}

const toastStyles = {
  success: {
    icon: CheckCircle2,
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-800",
  },

  error: {
    icon: AlertCircle,
    className:
      "border-red-200 bg-red-50 text-red-800",
  },

  warning: {
    icon: AlertTriangle,
    className:
      "border-amber-200 bg-amber-50 text-amber-800",
  },

  info: {
    icon: Info,
    className:
      "border-blue-200 bg-blue-50 text-blue-800",
  },
};

export default function Toast({
  message,
  type = "success",
  duration = 4000,
  onClose,
}: ToastProps) {

  useEffect(() => {
    if (!message || duration <= 0) return;

    const timeout = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timeout);
  }, [message, duration, onClose]);

  if (!message) return null;

  const config = toastStyles[type];
  const Icon = config.icon;

  return (
    <div
      role={
        type === "error" || type === "warning"
          ? "alert"
          : "status"
      }
      className={`
        fixed bottom-6 right-6 z-50
        flex items-center gap-3
        w-[calc(100%-3rem)] sm:w-auto
        max-w-md
        rounded-2xl border
        px-5 py-4
        shadow-floating
        animate-slide-up
        ${config.className}
      `}
    >
      <Icon
        size={23}
        className="shrink-0"
        aria-hidden="true"
      />

      <p className="flex-1 break-words text-sm font-semibold">
        {message}
      </p>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="
          ml-2 shrink-0 rounded-lg p-1
          transition hover:bg-black/5
        "
      >
        <X size={18} />
      </button>
    </div>
  );
}