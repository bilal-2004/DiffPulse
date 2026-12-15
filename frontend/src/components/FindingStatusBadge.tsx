
import {
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type {
  FindingStatus,
} from "../types/models";

// ==========================================
// Component Props
// ==========================================

interface FindingStatusBadgeProps {
  status: FindingStatus;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
}

// ==========================================
// Finding Status Configuration
// ==========================================

interface StatusConfig {
  label: string;
  description: string;
  icon: LucideIcon;
  className: string;
}

const STATUS_CONFIG: Record<
  FindingStatus,
  StatusConfig
> = {

  pending: {
    label: "Pending",
    description:
      "Waiting for an authorized human reviewer.",
    icon: Clock,
    className:
      "border-amber-200 bg-amber-100 text-amber-700",
  },

  accepted: {
    label: "Accepted",
    description:
      "Finding accepted by a human reviewer.",
    icon: CheckCircle2,
    className:
      "border-emerald-200 bg-emerald-100 text-emerald-700",
  },

  dismissed: {
    label: "Dismissed",
    description:
      "Finding dismissed with a documented reason.",
    icon: XCircle,
    className:
      "border-slate-200 bg-slate-100 text-slate-600",
  },

};

// ==========================================
// Badge Size Configuration
// ==========================================

const SIZE_CONFIG = {

  sm: {
    className:
      "gap-1 px-2.5 py-1 text-[10px]",
    iconSize: 12,
  },

  md: {
    className:
      "gap-1.5 px-3 py-1.5 text-xs",
    iconSize: 14,
  },

  lg: {
    className:
      "gap-2 px-4 py-2 text-sm",
    iconSize: 17,
  },

};

// ==========================================
// Finding Status Badge Component
// ==========================================

export default function FindingStatusBadge({
  status,
  size = "md",
  showIcon = true,
}: FindingStatusBadgeProps) {

  const config =
    STATUS_CONFIG[status];

  const sizeConfig =
    SIZE_CONFIG[size];

  const StatusIcon =
    config.icon;

  return (

    <span
      title={config.description}
      aria-label={`Finding status: ${config.label}`}
      className={`
        inline-flex
        w-fit
        shrink-0
        items-center
        whitespace-nowrap
        rounded-full
        border
        font-bold
        transition-colors
        duration-300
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
