// src/components/WishlistHydrator.tsx
"use client";

import { useEffect } from "react";
import { useWishlist } from "../lib/store";
import { createClient } from "../utils/supabase/client";

export default function WishlistHydrator({
  wishlistIds,
  userId
}: {
  wishlistIds: string[];
  userId: string | null;
}) {
  const { setWishlist, setUserId } = useWishlist();

  // Sync whenever the server-provided user or list actually changes (login, logout, revalidation).
  // It used to sync only once per page load, so after logging out the old hearts stayed filled.
  const idsKey = wishlistIds.join(",");
  useEffect(() => {
    setWishlist(idsKey ? idsKey.split(",") : []);
    setUserId(userId);
  }, [idsKey, userId, setWishlist, setUserId]);

  // Also clear immediately on a client-side sign-out (before any server re-render)
  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((event: string) => {
      if (event === "SIGNED_OUT") {
        setUserId(null);
        setWishlist([]);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [setWishlist, setUserId]);

  return null;
}
