
import {
  Clock,
  CloudDownload,
  Filter,
  ScanSearch,
  FileText,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type {
  AnalysisStatus,
} from "../types/models";

// ==========================================
// Component Props
// ==========================================

interface AnalysisStatusBadgeProps {
  status: AnalysisStatus;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
}

// ==========================================
// Status Configuration Interface
// ==========================================

interface StatusConfig {
  label: string;
  description: string;
  icon: LucideIcon;
  className: string;
  animated: boolean;
}

// ==========================================
// Analysis Status Configuration
// ==========================================

const STATUS_CONFIG: Record<
  AnalysisStatus,
  StatusConfig
> = {
  queued: {
    label: "Queued",
    description: "Waiting to start analysis",
    icon: Clock,
    className:
      "border-slate-200 bg-slate-100 text-slate-600",
    animated: false,
  },

  fetching: {
    label: "Fetching",
    description: "Retrieving GitHub changes",
    icon: CloudDownload,
    className:
      "border-blue-200 bg-blue-100 text-blue-700",
    animated: true,
  },

  filtering: {
    label: "Filtering",
    description: "Filtering unnecessary files",
    icon: Filter,
    className:
      "border-cyan-200 bg-cyan-100 text-cyan-700",
    animated: true,
  },

  checking: {
    label: "Checking",
    description: "Analyzing code changes",
    icon: ScanSearch,
    className:
      "border-violet-200 bg-violet-100 text-violet-700",
    animated: true,
  },

  summarizing: {
    label: "Summarizing",
    description: "Preparing analysis results",
    icon: FileText,
    className:
      "border-amber-200 bg-amber-100 text-amber-700",
    animated: true,
  },

  done: {
    label: "Completed",
    description: "Analysis successfully completed",
    icon: CheckCircle2,
    className:
      "border-emerald-200 bg-emerald-100 text-emerald-700",
    animated: false,
  },

  failed: {
    label: "Failed",
    description: "Analysis encountered an error",
    icon: AlertCircle,
    className:
      "border-red-200 bg-red-100 text-red-700",
    animated: false,
  },
};

// ==========================================
// Badge Size Configuration
// ==========================================

const SIZE_CONFIG = {
  sm: {
    className: "gap-1 px-2.5 py-1 text-[10px]",
    iconSize: 12,
  },

  md: {
    className: "gap-1.5 px-3 py-1.5 text-xs",
    iconSize: 14,
  },

  lg: {
    className: "gap-2 px-4 py-2 text-sm",
    iconSize: 17,
  },
};

// ==========================================
// Analysis Status Badge Component
// ==========================================

export default function AnalysisStatusBadge({
  status,
  size = "md",
  showIcon = true,
}: AnalysisStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  const sizeConfig = SIZE_CONFIG[size];

  const StatusIcon = config.icon;

  return (
    <span
      title={config.description}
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
          className={
            config.animated
              ? "motion-safe:animate-pulse"
              : ""
          }
        />
      )}

      {config.label}
    </span>
  );
}
