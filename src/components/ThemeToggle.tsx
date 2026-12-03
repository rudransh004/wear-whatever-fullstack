"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

// true after hydration, false during SSR (avoids a setState-in-effect "mounted" flag)
const subscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);

/** Sliding dark/light switch. Dark is the default; the choice persists in localStorage. */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useHydrated();
  // Before hydration the theme is unknown on the server; render the default (dark) state.
  const isDark = !hydrated || resolvedTheme !== "light";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`relative inline-flex h-7 w-[3.25rem] shrink-0 items-center rounded-full border border-foreground/15 bg-ink-900 p-0.5 transition-colors hover:border-accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-ink focus-visible:ring-offset-2 focus-visible:ring-offset-background ${className}`}
    >
      {/* track icons */}
      <Sun aria-hidden className="absolute left-1.5 h-3.5 w-3.5 text-ink-500" />
      <Moon aria-hidden className="absolute right-1.5 h-3.5 w-3.5 text-ink-500" />
      {/* thumb */}
      <span
        aria-hidden
        className={`relative z-10 flex h-[1.375rem] w-[1.375rem] items-center justify-center rounded-full bg-accent text-black shadow-md transition-transform duration-300 ease-out ${isDark ? "translate-x-[1.5rem]" : "translate-x-0"}`}
      >
        {isDark ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
      </span>
    </button>
  );
}
