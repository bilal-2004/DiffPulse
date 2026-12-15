
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Users,
  UserPlus,
  ShieldCheck,
  Code2,
  Info,
  Trash2,
  Lock,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { apiClient } from "../api/ApiClient";
import { normalizeApiError } from "../api/ApiError";

import AddMemberDialog from "./AddMemberDialog";
import RemoveMemberDialog from "./RemoveMemberDialog";
import Toast from "./Toast";

import type { Repository } from "../types/models";

import type {
  RepositoryMember,
} from "../api/ApiClient";

// ==========================================
// Component Props
// ==========================================

interface MembersTabProps {
  repository: Repository;
}

// ==========================================
// Members Tab Component
// ==========================================

export default function MembersTab({
  repository,
}: MembersTabProps) {
  const { user } = useAuth();

  const [members, setMembers] =
    useState<RepositoryMember[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] = useState("");

  const [actionError, setActionError] =
    useState("");

  const [showAddDialog, setShowAddDialog] =
    useState(false);

  const [notification, setNotification] =
    useState("");

  const [memberToRemove, setMemberToRemove] =
    useState<RepositoryMember | null>(null);

  const isMaintainer =
    repository.my_role === "maintainer";

  // ==========================================
  // Load Repository Members
  // ==========================================

  const loadMembers = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const data = await apiClient.getMembers(
        repository.id
      );

      setMembers(data);
    } catch (err: unknown) {
      setError(
        normalizeApiError(err).toUserMessage()
      );
    } finally {
      setIsLoading(false);
    }
  }, [repository.id]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const dismissNotification = useCallback(() => {
    setNotification("");
  }, []);

  // ==========================================
  // Member Statistics
  // ==========================================

  const maintainerCount = members.filter(
    (member) => member.role === "maintainer"
  ).length;

  const developerCount = members.filter(
    (member) => member.role === "developer"
  ).length;

  // ==========================================
  // Add Member Success Handler
  // ==========================================

  function handleMemberAdded(
    member: RepositoryMember
  ) {
    setMembers((previous) => [
      ...previous.filter(
        (item) => item.id !== member.id
      ),
      member,
    ]);

    setShowAddDialog(false);
    setActionError("");

    setNotification(
      `${member.name} was added successfully.`
    );
  }

  // ==========================================
  // Remove Member Handler
  // ==========================================

  function handleRemoveMember(member: RepositoryMember) {
    if (!isMaintainer || memberToRemove !== null) return;
    setActionError("");
    if (member.id === user?.id) return;
    if (member.role === "maintainer" && maintainerCount <= 1) {
      setActionError("The last Maintainer cannot be removed.");
      return;
    }
    setMemberToRemove(member);
  }

  function handleMemberRemoved(member: RepositoryMember) {
    setMembers((previous) =>
      previous.filter((item) => item.id !== member.id)
    );
    setMemberToRemove(null);
    setActionError("");
    setNotification(`${member.name} was removed successfully.`);
  }

  // ==========================================
  // Generate User Initials
  // ==========================================

  function getInitials(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase();
  }

  // ==========================================
  // Members Interface
  // ==========================================

  return (
    <div className="space-y-6">

      <section className="glass-panel p-6 sm:p-8">

        {/* Members Header */}

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-4">

            <div className="rounded-2xl bg-aurora-primary/10 p-4 text-aurora-primary">
              <Users size={27} />
            </div>

            <div>

              <h2 className="text-xl font-extrabold text-aurora-text">
                Repository members
              </h2>

              <p className="mt-1 text-sm text-aurora-muted">
                Manage access and collaborate with
                your team.
              </p>

            </div>

          </div>

          {isMaintainer && (

            <button
              type="button"
              disabled={
                isLoading ||
                !!error ||
                memberToRemove !== null
              }
              onClick={() => setShowAddDialog(true)}
              className="glass-button flex items-center gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UserPlus size={18} />
              Add member
            </button>

          )}

        </div>

        {/* Role Information */}

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-aurora-glacier/60 bg-aurora-glacier/20 p-4">

          <Info
            size={19}
            className="mt-0.5 shrink-0 text-aurora-primary"
          />

          <p className="text-sm leading-relaxed text-aurora-muted">

            {isMaintainer
              ? "As a Maintainer, you can add and remove repository members. Every repository must retain at least one Maintainer."
              : "As a Developer, you can view repository members. Only Maintainers can manage repository access."}

          </p>

        </div>

        {/* Member Statistics */}

        {!isLoading && !error && (

          <div className="mt-6 grid gap-3 sm:grid-cols-3">

            <div className="rounded-2xl border border-white/80 bg-white/40 p-4">

              <div className="flex items-center gap-2 text-aurora-muted">
                <Users size={17} />

                <span className="text-xs font-semibold">
                  Total members
                </span>
              </div>

              <p className="mt-3 text-3xl font-extrabold text-aurora-text">
                {members.length}
              </p>

            </div>

            <div className="rounded-2xl border border-white/80 bg-white/40 p-4">

              <div className="flex items-center gap-2 text-violet-700">
                <ShieldCheck size={17} />

                <span className="text-xs font-semibold">
                  Maintainers
                </span>
              </div>

              <p className="mt-3 text-3xl font-extrabold text-aurora-text">
                {maintainerCount}
              </p>

            </div>

            <div className="rounded-2xl border border-white/80 bg-white/40 p-4">

              <div className="flex items-center gap-2 text-blue-700">
                <Code2 size={17} />

                <span className="text-xs font-semibold">
                  Developers
                </span>
              </div>

              <p className="mt-3 text-3xl font-extrabold text-aurora-text">
                {developerCount}
              </p>

            </div>

          </div>

        )}

        {/* Action Error */}

        {actionError && (

          <div
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >

            <AlertCircle
              size={19}
              className="shrink-0"
            />

            <p className="flex-1">
              {actionError}
            </p>

            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => setActionError("")}
            >
              <X size={18} />
            </button>

          </div>

        )}

        {/* Members List Header */}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">

          <h3 className="text-sm font-extrabold uppercase tracking-wider text-aurora-muted">
            Team members
            {!isLoading && !error
              ? ` · ${members.length}`
              : ""}
          </h3>

          <button
            type="button"
            onClick={() => void loadMembers()}
            disabled={
              isLoading ||
              memberToRemove !== null
            }
            className="flex items-center gap-2 rounded-xl border border-white bg-white/50 px-4 py-2.5 text-xs font-semibold text-aurora-muted transition-all hover:bg-white hover:text-aurora-primary disabled:opacity-50"
          >

            <RefreshCw
              size={15}
              className={
                isLoading ? "animate-spin" : ""
              }
            />

            Refresh

          </button>

        </div>

        {/* Loading State */}

        {isLoading ? (

          <div
            role="status"
            className="flex flex-col items-center py-16"
          >

            <LoaderCircle
              size={32}
              className="animate-spin text-aurora-primary"
            />

            <p className="mt-4 text-sm text-aurora-muted">
              Loading repository members...
            </p>

          </div>

        ) : error ? (

          /* Error State */

          <div
            role="alert"
            className="mt-5 flex flex-col items-center rounded-2xl border border-red-100 bg-red-50/50 px-6 py-12 text-center"
          >

            <AlertCircle
              size={35}
              className="text-red-500"
            />

            <h3 className="mt-4 font-bold text-aurora-text">
              Unable to load members
            </h3>

            <p className="mt-2 text-sm text-aurora-muted">
              {error}
            </p>

            <button
              type="button"
              onClick={() => void loadMembers()}
              className="glass-button mt-5 text-sm"
            >
              Try again
            </button>

          </div>

        ) : members.length === 0 ? (

          /* Empty State */

          <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-aurora-glacier bg-white/20 px-6 py-14 text-center">

            <Users
              size={38}
              className="text-aurora-primary"
            />

            <h3 className="mt-4 font-bold text-aurora-text">
              No members found
            </h3>

            <p className="mt-2 text-sm text-aurora-muted">
              Repository members will appear here.
            </p>

          </div>

        ) : (

          /* Members List */

          <div className="mt-5 space-y-3">

            {members.map((member) => {
              const isCurrentUser =
                member.id === user?.id;

              const isMemberMaintainer =
                member.role === "maintainer";

              const isLastMaintainer =
                isMemberMaintainer &&
                maintainerCount <= 1;

              const canRemove =
                isMaintainer &&
                !isCurrentUser &&
                !isLastMaintainer;

              return (

                <article
                  key={member.id}
                  className="flex flex-col gap-4 rounded-2xl border border-white/80 bg-white/40 p-4 transition-all hover:bg-white/70 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5"
                >

                  {/* Member Identity */}

                  <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto sm:flex-1 sm:gap-4">

                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-sm ${
                        isMemberMaintainer
                          ? "bg-gradient-to-br from-aurora-primary to-aurora-lavender"
                          : "bg-gradient-to-br from-blue-500 to-blue-300"
                      }`}
                    >
                      {getInitials(member.name)}
                    </div>

                    <div className="min-w-0">

                      <div className="flex flex-wrap items-center gap-2">

                        <h4 className="break-words text-sm font-extrabold text-aurora-text">
                          {member.name}
                        </h4>

                        {isCurrentUser && (

                          <span className="rounded-full bg-aurora-primary/10 px-2 py-0.5 text-[10px] font-bold text-aurora-primary">
                            You
                          </span>

                        )}

                      </div>

                      <p className="mt-1 text-xs text-aurora-muted [overflow-wrap:anywhere]">
                        {member.email}
                      </p>

                    </div>

                  </div>

                  <div className="flex w-full items-center justify-between gap-3 border-t border-white/70 pt-3 sm:w-auto sm:justify-start sm:gap-4 sm:border-0 sm:pt-0">
                  {/* Member Role */}

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                      isMemberMaintainer
                        ? "bg-violet-100 text-violet-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >

                    {isMemberMaintainer ? (
                      <ShieldCheck size={14} />
                    ) : (
                      <Code2 size={14} />
                    )}

                    {isMemberMaintainer
                      ? "Maintainer"
                      : "Developer"}

                  </span>

                  {/* Member Management Controls */}

                  {isMaintainer && (

                    <div className="flex items-center">

                      {canRemove ? (

                        <button
                          type="button"
                          title={`Remove ${member.name}`}
                          aria-label={`Remove ${member.name}`}
                          disabled={memberToRemove !== null}
                          onClick={() =>
                            handleRemoveMember(member)
                          }
                          className="rounded-xl border border-red-100 bg-red-50 p-3 text-red-500 transition-all hover:bg-red-100 hover:text-red-700 disabled:opacity-50"
                        >

                          <Trash2 size={18} />

                        </button>

                      ) : (

                        <div
                          title={
                            isLastMaintainer
                              ? "The last Maintainer cannot be removed."
                              : "You cannot remove yourself from this interface."
                          }
                          className="rounded-xl border border-white bg-white/40 p-3 text-slate-400"
                        >

                          <Lock size={18} />

                        </div>

                      )}

                    </div>

                  )}

                  </div>

                </article>

              );
            })}

          </div>

        )}

      </section>

      {/* Add Member Dialog */}

      {showAddDialog && isMaintainer && (

        <AddMemberDialog
          repositoryId={repository.id}
          onClose={() => setShowAddDialog(false)}
          onSuccess={handleMemberAdded}
        />

      )}

      {/* Remove Member Dialog */}
      {memberToRemove && isMaintainer && (
        <RemoveMemberDialog
          repositoryId={repository.id}
          member={memberToRemove}
          onClose={() => setMemberToRemove(null)}
          onSuccess={handleMemberRemoved}
        />
      )}

      {/* Success Notification */}
      {notification && (
        <Toast
          message={notification}
          type="success"
          onClose={dismissNotification}
        />
      )}

    </div>
  );
}
