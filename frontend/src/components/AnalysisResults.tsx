
import { useState } from "react";

import {
  ScanSearch,
  FileText,
  ListChecks,
  CheckCircle2,
  ShieldCheck,
  Clock,
} from "lucide-react";

import type {
  LucideIcon,
} from "lucide-react";

import type {
  Analysis,
} from "../types/models";

import FindingsTab from "./FindingsTab";
import ReviewReportTab from "./ReviewReportTab";
import ChangelogTab from "./ChangelogTab";

// ==========================================
// Component Props
// ==========================================

interface AnalysisResultsProps {
  analysis: Analysis;
}

// ==========================================
// Results Tab Types
// ==========================================

type ResultsTab =
  | "findings"
  | "report"
  | "changelog";

interface TabConfig {
  id: ResultsTab;
  label: string;
  description: string;
  icon: LucideIcon;
}

// ==========================================
// Tab Configuration
// ==========================================

const RESULT_TABS: TabConfig[] = [

  {
    id: "findings",
    label: "Findings",
    description: "Detected code issues",
    icon: ScanSearch,
  },

  {
    id: "report",
    label: "Review report",
    description: "Review summary",
    icon: FileText,
  },

  {
    id: "changelog",
    label: "Changelog",
    description: "Release documentation",
    icon: ListChecks,
  },

];

// ==========================================
// Main Analysis Results Component
// ==========================================

export default function AnalysisResults({
  analysis,
}: AnalysisResultsProps) {

  const [activeTab, setActiveTab] =
    useState<ResultsTab>("findings");

  // ========================================
  // Ensure Analysis Is Completed
  // ========================================

  if (analysis.status !== "done") {

    return (

      <section className="glass-panel p-6">

        <div className="flex items-start gap-3">

          <Clock
            size={23}
            className="shrink-0 text-aurora-primary"
          />

          <div>

            <h2 className="font-extrabold text-aurora-text">

              Results unavailable

            </h2>

            <p className="mt-2 text-xs leading-relaxed text-aurora-muted">

              Analysis results will become available
              after the analysis completes successfully.

            </p>

          </div>

        </div>

      </section>

    );

  }

  // ========================================
  // Component Interface
  // ========================================

  return (

    <section className="animate-slide-up space-y-6">

      {/* ==================================
          Results Header
      ================================== */}

      <div className="glass-panel p-5 sm:p-6">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-4">

            <div className="shrink-0 rounded-2xl bg-emerald-100 p-4 text-emerald-600">

              <CheckCircle2 size={29} />

            </div>

            <div>

              <h2 className="text-xl font-extrabold text-aurora-text sm:text-2xl">

                Analysis results

              </h2>

              <p className="mt-2 text-xs leading-relaxed text-aurora-muted">

                Review detected issues and prepare
                release documentation.

              </p>

            </div>

          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700">

            <CheckCircle2 size={15} />

            Completed

          </span>

        </div>

        {/* Pull Request Information */}

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-aurora-glacier/30 pt-4">

          <span className="rounded-lg bg-aurora-primary/10 px-3 py-1.5 text-xs font-bold text-aurora-primary">

            PR #{analysis.pr_number}

          </span>

          <span className="break-words text-xs font-semibold text-aurora-muted">

            {analysis.pr_title}

          </span>

        </div>

      </div>

      {/* ==================================
          Results Navigation
      ================================== */}

      <nav
        aria-label="Analysis results sections"
        className="glass-panel p-2"
      >

        <div className="grid grid-cols-3 gap-2">

          {RESULT_TABS.map((tab) => {

            const TabIcon = tab.icon;

            const isActive =
              activeTab === tab.id;

            return (

              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setActiveTab(tab.id)
                }
                className={`
                  flex
                  min-w-0
                  flex-col
                  items-center
                  justify-center
                  gap-2
                  rounded-2xl
                  px-2
                  py-4
                  text-center
                  transition-all
                  duration-300
                  focus-visible:outline
                  focus-visible:outline-2
                  focus-visible:outline-offset-2
                  focus-visible:outline-aurora-primary
                  sm:flex-row
                  sm:gap-3
                  sm:px-4
                  sm:py-5
                  sm:text-left
                  ${
                    isActive
                      ? "bg-aurora-primary text-white shadow-glass"
                      : "text-aurora-muted hover:bg-white/70 hover:text-aurora-primary"
                  }
                `}
              >

                <TabIcon
                  size={22}
                  className="shrink-0"
                  aria-hidden="true"
                />

                <div className="min-w-0">

                  <span className="block text-[11px] font-extrabold sm:text-sm">

                    {tab.label}

                  </span>

                  <span
                    className={`
                      mt-1
                      hidden
                      text-[10px]
                      lg:block
                      ${
                        isActive
                          ? "text-white/70"
                          : "text-aurora-muted"
                      }
                    `}
                  >

                    {tab.description}

                  </span>

                </div>

              </button>

            );

          })}

        </div>

      </nav>

      {/* ==================================
          Findings Tab
      ================================== */}

      <div hidden={activeTab !== "findings"}>

        <FindingsTab
          key={analysis.id}
          analysisId={analysis.id}
        />

      </div>

      {/* ==================================
          Review Report Tab
      ================================== */}

      {activeTab === "report" && (
        <ReviewReportTab key={analysis.id} analysis={analysis} />
      )}

      {/* ==================================
          Changelog Tab
      ================================== */}

      {activeTab === "changelog" && (
        <ChangelogTab key={analysis.id} analysis={analysis} />
      )}

      {/* ==================================
          Human-Controlled Review Footer
      ================================== */}

      <div className="flex items-start justify-center gap-2 rounded-xl border border-white/70 bg-white/30 p-4">

        <ShieldCheck
          size={17}
          className="shrink-0 text-aurora-primary"
        />

        <p className="text-center text-[11px] leading-relaxed text-aurora-muted">

          AI assists. Humans decide.
          All final review decisions remain under
          authorized human control.

        </p>

      </div>

    </section>

  );
}
