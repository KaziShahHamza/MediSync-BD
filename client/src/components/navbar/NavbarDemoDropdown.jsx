// client/src/components/navbar/NavbarDemoDropdown.jsx

// Renders the logged-out "Try Demo" dropdown for desktop and quick-try section for mobile.
// Lets visitors launch a 2-hour writable guest session or read-only demo persona in one click.

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Sparkles, UserCheck } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import apiClient from "../../utils/apiClient";
import { NavbarDropdown } from "./Navbar";

// Shared hook that loads demo personas and handles 1-click guest/demo auth.
function useDemoQuickActions(onNavigation) {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [personas, setPersonas] = useState([]);
  const [activeKey, setActiveKey] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadPersonas() {
      try {
        const data = await apiClient("/api/auth/demo-personas", {
          skipUnauthorizedEvent: true,
        });
        if (!cancelled && Array.isArray(data?.personas)) {
          setPersonas(data.personas);
        }
      } catch {
        // Keep guest action usable even if persona metadata fails to load.
      }
    }

    loadPersonas();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleStartGuest() {
    setActiveKey("guest");
    setError("");

    try {
      const data = await apiClient("/api/auth/guest", {
        method: "POST",
        skipUnauthorizedEvent: true,
      });

      login(data);
      onNavigation?.();
      navigate("/dashboard");
    } catch (err) {
      setError(err?.message || "Failed to start guest session.");
    } finally {
      setActiveKey("");
    }
  }

  async function handleSelectPersona(personaKey) {
    setActiveKey(personaKey);
    setError("");

    try {
      const data = await apiClient("/api/auth/demo", {
        method: "POST",
        body: { personaKey },
        skipUnauthorizedEvent: true,
      });

      login(data);
      onNavigation?.();
      navigate("/dashboard");
    } catch (err) {
      setError(err?.message || "Failed to start demo session.");
    } finally {
      setActiveKey("");
    }
  }

  return {
    personas,
    activeKey,
    error,
    isBusy: Boolean(activeKey),
    handleStartGuest,
    handleSelectPersona,
  };
}

// Desktop "Try Demo" dropdown for logged-out visitors.
export default function NavbarDemoDropdown({ onNavigation }) {
  const {
    personas,
    activeKey,
    error,
    isBusy,
    handleStartGuest,
    handleSelectPersona,
  } = useDemoQuickActions(onNavigation);

  return (
    <NavbarDropdown>
      <button type="button" className="nav-link">
        <Sparkles size={17} strokeWidth={2} className="text-sky-500 dark:text-sky-400" />
        <span>Try Demo</span>
        <ChevronDown size={15} strokeWidth={2} />
      </button>

      <div className="navbar-dropdown !w-72 p-2.5">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Instant Sandbox
          </span>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
            2h Writable
          </span>
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={handleStartGuest}
          className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-sky-200/90 px-3 py-2 text-left text-xs font-semibold text-blue-700 transition hover:border-sky-300 disabled:opacity-60 dark:border-sky-500/35 dark:text-sky-300 dark:hover:border-sky-400/50"
          style={{ backgroundImage: "var(--gradient-brand-soft)" }}
        >
          <span>
            {activeKey === "guest"
              ? "Starting guest session..."
              : "Continue as Guest (2h Trial)"}
          </span>
          <UserCheck size={15} className="shrink-0" />
        </button>

        {personas.length > 0 && (
          <div className="mt-2.5 border-t border-slate-200 pt-2.5 dark:border-slate-700">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Read-Only Personas
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                View Only
              </span>
            </div>

            <div className="space-y-1">
              {personas.map((persona) => {
                const loadingThis = activeKey === persona.key;

                return (
                  <button
                    key={persona.key}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSelectPersona(persona.key)}
                    className="flex w-full cursor-pointer flex-col rounded-lg px-2.5 py-1.5 text-left transition hover:bg-slate-100 disabled:opacity-60 dark:hover:bg-slate-800"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {loadingThis ? "Loading..." : persona.name}
                      </span>
                      {persona.bloodGroup && (
                        <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30">
                          {persona.bloodGroup}
                        </span>
                      )}
                    </div>
                    <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {persona.tagline}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <p className="mt-2 px-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
      </div>
    </NavbarDropdown>
  );
}

// Mobile drawer quick-try section for logged-out visitors.
export function NavbarDemoMobileSection({ onNavigation }) {
  const {
    personas,
    activeKey,
    error,
    isBusy,
    handleStartGuest,
    handleSelectPersona,
  } = useDemoQuickActions(onNavigation);

  return (
    <>
      <p className="mobile-drawer-section-label">Try Without Signing Up</p>
      <div className="mobile-drawer-group">
        <div className="space-y-2 p-1">
          <button
            type="button"
            disabled={isBusy}
            onClick={handleStartGuest}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-sky-200/90 px-3 py-2.5 text-left text-xs font-semibold text-blue-700 transition disabled:opacity-60 dark:border-sky-500/35 dark:text-sky-300"
            style={{ backgroundImage: "var(--gradient-brand-soft)" }}
          >
            <span>
              {activeKey === "guest"
                ? "Starting guest session..."
                : "Continue as Guest (2h Trial)"}
            </span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
              Writable
            </span>
          </button>

          {personas.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Demo Personas
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  View Only
                </span>
              </div>

              {personas.map((persona) => {
                const loadingThis = activeKey === persona.key;

                return (
                  <button
                    key={persona.key}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSelectPersona(persona.key)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-100 disabled:opacity-60 dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {loadingThis ? "Loading..." : persona.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {persona.tagline}
                      </p>
                    </div>
                    {persona.bloodGroup && (
                      <span className="ml-2 shrink-0 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30">
                        {persona.bloodGroup}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {error && (
            <p className="px-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
