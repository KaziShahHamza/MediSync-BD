// client/src/components/settings/DeleteAccountSection.jsx

// Renders the Danger Zone account deletion card and confirmation modal in Settings.
// Submits DELETE /api/auth/account, clears the local session, and redirects to home.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Trash2, X } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import apiClient from "../../utils/apiClient";

export default function DeleteAccountSection() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const isDemo = user?.role === "demo";
  const isGuest = user?.role === "guest";
  const canConfirm = confirmation.trim() === "DELETE" && !deleting;

  function openModal() {
    setConfirmation("");
    setPassword("");
    setError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (deleting) {
      return;
    }
    setModalOpen(false);
    setError("");
  }

  async function handleDeleteAccount(event) {
    event.preventDefault();
    if (!canConfirm) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      const payload = { confirmation: "DELETE" };
      if (!isGuest && password) {
        payload.password = password;
      }

      await apiClient("/api/auth/account", {
        method: "DELETE",
        body: payload,
        skipUnauthorizedEvent: true,
      });

      logout();
      navigate("/", { replace: true });
    } catch (err) {
      setError(err?.message || "Failed to delete account.");
      setDeleting(false);
    }
  }

  return (
    <>
      <section className="rounded-2xl border border-rose-200/90 bg-rose-50/40 p-6 shadow-sm dark:border-rose-500/30 dark:bg-rose-950/15">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
              <AlertTriangle size={18} strokeWidth={2} />
              <h2 className="text-base font-bold">Danger Zone</h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Permanently delete your MediSync account and erase all health logs,
              medicines, doctors, prescriptions, reports, and AI chat history.
            </p>
            {isDemo && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                Account deletion is disabled for shared read-only demo accounts.
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={isDemo}
            onClick={openModal}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-500/50 dark:bg-rose-600 dark:hover:bg-rose-500"
          >
            <Trash2 size={16} />
            <span>Delete Account</span>
          </button>
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-500/15">
                  <AlertTriangle size={20} />
                </span>
                <div>
                  <h3
                    id="delete-account-title"
                    className="text-base font-bold text-[var(--color-heading)]"
                  >
                    Delete Account Permanently?
                  </h3>
                  <p className="text-xs text-[var(--color-muted)]">
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={deleting}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mb-4 text-sm text-[var(--color-text)]">
              All of your personal health records, medicines, doctors, uploaded
              prescriptions and lab reports, lifestyle assessments, and AI
              conversations will be permanently removed.
            </p>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="space-y-4">
              {!isGuest && (
                <div>
                  <label
                    htmlFor="delete-account-password"
                    className="mb-1.5 block text-xs font-semibold text-[var(--color-heading)]"
                  >
                    Current Password
                  </label>
                  <input
                    id="delete-account-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Leave blank if you signed in with Google"
                    autoComplete="current-password"
                    className="input"
                    disabled={deleting}
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="delete-account-confirmation"
                  className="mb-1.5 block text-xs font-semibold text-[var(--color-heading)]"
                >
                  Type <span className="font-mono text-rose-600 dark:text-rose-400">DELETE</span> to confirm
                </label>
                <input
                  id="delete-account-confirmation"
                  type="text"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                  className="input"
                  disabled={deleting}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={deleting}
                  className="btn-secondary !h-10 !px-4"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canConfirm}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 size={15} />
                  <span>{deleting ? "Deleting..." : "Permanently Delete"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
