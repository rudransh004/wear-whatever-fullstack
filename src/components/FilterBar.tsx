"use client";
import { useFilters } from "../lib/store";
import { Search } from "lucide-react";

// Curated order shown first; any other categories that exist in the catalogue follow alphabetically.
const FEATURED = ["Oversized", "Graphic", "Anime", "Artist", "Automotive", "Essential", "Urban"];

// "Space_edition" -> "Space edition" (label only; filtering uses the exact category value)
const label = (cat: string) => cat.replace(/_/g, " ");

export default function FilterBar({ available }: { available?: string[] }) {
  const { searchQuery, setSearchQuery, selectedCategory, setCategory } = useFilters();
  // Without `available`, fall back to the curated list (previous behaviour).
  // Previously products in e.g. "Lifestyle" or "Crop Top" were only reachable via "All".
  const extra = (available ?? []).filter((c) => c && !FEATURED.includes(c)).sort((a, b) => a.localeCompare(b));
  const featured = available ? FEATURED.filter((c) => available.includes(c)) : FEATURED;
  const categories = ["All", ...featured, ...extra];

  return (
    <div className="max-w-7xl mx-auto mb-10 w-full">
      <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between w-full">
        
        {/* Sleek Categories Strip (Horizontally scrollable on mobile) */}
        <div className="flex gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-5 py-2.5 text-[10px] md:text-xs font-mono uppercase tracking-widest transition-all whitespace-nowrap rounded-sm ${
                selectedCategory === cat 
                ? "bg-accent text-black font-black shadow-[0_0_15px_rgba(240,200,8,0.2)]" 
                : "bg-ink-900/50 text-ink-400 border border-foreground/5 hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              {label(cat)}
            </button>
          ))}
        </div>

        {/* Premium Search Input */}
        <div className="relative w-full md:w-72 shrink-0">
          <input
            type="text"
            placeholder="SEARCH CATALOG..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-ink-900/50 border border-foreground/10 py-3 pl-10 pr-4 text-foreground font-mono text-xs focus:border-accent-ink focus:bg-void outline-none transition-all uppercase placeholder-ink-600"
          />
          <Search className="w-4 h-4 text-ink-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

      </div>
    </div>
  );
}