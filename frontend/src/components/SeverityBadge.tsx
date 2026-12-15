
import {
  ShieldAlert,
  AlertTriangle,
  Info,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type {
  Severity,
} from "../types/models";

// ==========================================
// Component Props
// ==========================================

interface SeverityBadgeProps {
  severity: Severity;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
}

// ==========================================
// Severity Configuration
// ==========================================

interface SeverityConfig {
  label: string;
  description: string;
  icon: LucideIcon;
  className: string;
}

const SEVERITY_CONFIG: Record<
  Severity,
  SeverityConfig
> = {
  high: {
    label: "HIGH",
    description:
      "High severity issue requiring priority review.",
    icon: ShieldAlert,
    className:
      "border-red-200 bg-red-100 text-red-700",
  },

  medium: {
    label: "MEDIUM",
    description:
      "Medium severity issue requiring attention.",
    icon: AlertTriangle,
    className:
      "border-amber-200 bg-amber-100 text-amber-700",
  },

  low: {
    label: "LOW",
    description:
      "Low severity code quality or maintainability issue.",
    icon: Info,
    className:
      "border-slate-200 bg-slate-100 text-slate-600",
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
// Severity Badge Component
// ==========================================

export default function SeverityBadge({
  severity,
  size = "md",
  showIcon = true,
}: SeverityBadgeProps) {

  const config =
    SEVERITY_CONFIG[severity];

  const sizeConfig =
    SIZE_CONFIG[size];

  const SeverityIcon =
    config.icon;

  return (
    <span
      title={config.description}
      aria-label={`${config.label} severity`}
      className={`
        inline-flex
        w-fit
        shrink-0
        items-center
        whitespace-nowrap
        rounded-full
        border
        font-extrabold
        tracking-wide
        transition-colors
        duration-300
        ${config.className}
        ${sizeConfig.className}
      `}
    >

      {showIcon && (

        <SeverityIcon
          size={sizeConfig.iconSize}
          aria-hidden="true"
        />

      )}

      {config.label}

    </span>
  );
}
