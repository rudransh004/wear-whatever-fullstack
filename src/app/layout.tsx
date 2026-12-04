// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono, DM_Sans } from "next/font/google";
import "./globals.css";
import NavBar from "../components/NavBar";
import CartSidebar from "../components/CartSidebar";
import Footer from "../components/Footer";
import WishlistProvider from "../components/WishlistProvider";
import { ThemeProvider } from "../components/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Brand body font, self-hosted at build time (the Google Fonts @import was blocked by the CSP)
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "WEAR WHATEVER | Design The Void",
  description: "Algorithmic brutalism meets premium heavyweight garments. Design your 1-of-1 piece using AI.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    // "dark" is the server default; next-themes swaps it before paint if the user chose light.
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${dmSans.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
        suppressHydrationWarning
      >
        <ThemeProvider nonce={nonce}>
          <NavBar />
          <CartSidebar />

          {/* 'flex-grow' ensures the main content pushes the footer to the bottom of the screen */}
          <main className="flex-grow">
            <WishlistProvider />
            {children}
          </main>

          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
