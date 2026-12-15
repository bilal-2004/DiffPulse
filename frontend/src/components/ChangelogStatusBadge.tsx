import {
  FilePenLine,
  CheckCircle2,
} from "lucide-react";

import type {
  ChangelogStatus,
} from "../types/models";

interface ChangelogStatusBadgeProps {
  status: ChangelogStatus;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
}

const STATUS_CONFIG = {
  draft: {
    label: "Draft",
    icon: FilePenLine,
    className:
      "border-amber-200 bg-amber-100 text-amber-700",
  },

  approved: {
    label: "Approved",
    icon: CheckCircle2,
    className:
      "border-emerald-200 bg-emerald-100 text-emerald-700",
  },
};

const SIZE_CONFIG = {
  sm: {
    className: "px-2 py-1 text-[10px]",
    iconSize: 12,
  },

  md: {
    className: "px-3 py-1.5 text-xs",
    iconSize: 14,
  },

  lg: {
    className: "px-4 py-2 text-sm",
    iconSize: 17,
  },
};

export default function ChangelogStatusBadge({
  status,
  size = "md",
  showIcon = true,
}: ChangelogStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  const sizeConfig = SIZE_CONFIG[size];

  const StatusIcon = config.icon;

  return (
    <span
      className={`
        inline-flex
        items-center
        justify-center
        gap-1.5
        whitespace-nowrap
        rounded-full
        border
        font-bold
        ${config.className}
        ${sizeConfig.className}
      `}
    >
      {showIcon && (
        <StatusIcon
          size={sizeConfig.iconSize}
          aria-hidden="true"
        />
      )}

      {config.label}
    </span>
  );
}