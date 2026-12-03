"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Dark is the default; the user's choice is saved in localStorage ("theme").
 * next-themes injects a tiny inline script that applies the saved theme before
 * first paint (no flash), so it needs the CSP nonce from the proxy.
 */
export function ThemeProvider({ children, nonce }: { children: React.ReactNode; nonce?: string }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      themes={["dark", "light"]}
      disableTransitionOnChange
      nonce={nonce}
    >
      {children}
    </NextThemesProvider>
  );
}
