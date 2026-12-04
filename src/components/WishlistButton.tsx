// src/components/WishlistButton.tsx
"use client";

import { Heart } from "lucide-react";
import { useWishlist } from "../lib/store";
import { toggleWishlist } from "../lib/actions";
import { useRouter } from "next/navigation"; // 1. Import the Next.js router

export default function WishlistButton({ productId }: { productId: string }) {
  const { wishlistIds, userId, clientToggle, setUserId, setWishlist } = useWishlist();
  const router = useRouter(); // 2. Initialize the router
  
  const isWishlisted = wishlistIds.includes(productId);

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault(); // Stop product page click redirection
    
    // 3. Enterprise Auth Check: Redirect instead of browser alert
    if (!userId) {
      router.push("/login?error=Please login to save items to your archive.");
      return;
    }

    // 1. Instant optimistic UI feedback
    clientToggle(productId);

    // 2. Persist to Postgres database in background.
    // The action reports failures as { error } (it doesn't throw), so check the result too.
    try {
      const result = await toggleWishlist(userId, productId);
      if (result && "error" in result) {
        clientToggle(productId); // revert the optimistic toggle
        if (result.error === "UNAUTHORIZED") {
          // Session ended (e.g. logged out in another tab): reset and send to login
          setUserId(null);
          setWishlist([]);
          router.push("/login?error=Please login to save items to your archive.");
        }
      }
    } catch {
      // Network / server failure: revert the optimistic toggle
      clientToggle(productId);
      console.error("Failed to sync wishlist with database");
    }
  };

  return (
    <button 
      onClick={handleToggle}
      className="p-2 border border-foreground/10 bg-void/40 text-foreground hover:border-accent-ink transition-colors duration-300 z-50 relative group"
    >
      <Heart 
        size={18} 
        className={`transition-all duration-300 ${isWishlisted ? "fill-accent text-accent-ink" : "text-foreground group-hover:scale-110"}`} 
      />
    </button>
  );
}