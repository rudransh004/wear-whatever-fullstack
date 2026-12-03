"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Menu, X, ShoppingCart, User, Search, Wand2, Info, Heart } from 'lucide-react';
import { useScrollSpy } from '../hooks/useScrollSpy';
import ThemeToggle from "./ThemeToggle";

import { useCart, useWishlist, useFilters } from '../lib/store'; 
import { createClient } from '../utils/supabase/client';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  
  const { openCart, items } = useCart();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const supabase = createClient();

  const activeSection = useScrollSpy(['hero', 'shop']); 
  const itemCount = items.reduce((acc: number, item: any) => acc + item.quantity, 0);
  const { wishlistIds } = useWishlist();

  useEffect(() => {
    setMounted(true);
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();
  }, [supabase]);

  const { setSearchQuery: setGlobalSearch } = useFilters(); 

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setGlobalSearch(searchQuery); 
      setIsSearchOpen(false);
      setSearchQuery(""); 
      
      if (window.location.pathname === '/' || window.location.pathname === '') {
        const target = document.getElementById('shop');
        if (target) {
          const yOffset = target.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top: yOffset, behavior: 'smooth' });
        }
      } else {
        router.push('/#shop');
      }
    }
  };

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    if (window.location.pathname === '/' || window.location.pathname === '') {
      e.preventDefault();
      const target = document.getElementById(targetId);
      if (target) {
        const yOffset = target.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: yOffset, behavior: 'smooth' });
      }
    }
    setIsOpen(false);
  };

  return (
    // UPDATED: Dynamic background and borders based on theme
    <nav className="fixed top-0 w-full z-50 bg-void/90 backdrop-blur-md border-b border-foreground/10 transition-colors duration-500">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 md:h-20">
          
          <div className="flex-shrink-0 flex items-center">
            <Link href="/">
              <img src="/logo.webp" width={600} height={170} alt="Wear Whatever Logo" className="h-7 sm:h-8 md:h-10 w-auto object-contain cursor-pointer hover:opacity-80 transition-opacity" />
            </Link>
          </div>

          <div className="hidden md:flex items-center space-x-8 ml-10 flex-1">
            <Link href="/#hero" onClick={(e) => handleNavClick(e, 'hero')} className={`text-sm font-mono tracking-widest font-bold transition-colors ${activeSection === 'hero' ? 'text-accent-ink' : 'text-foreground hover:text-accent-ink'}`}>
              HOME
            </Link>
            <Link href="/#shop" onClick={(e) => handleNavClick(e, 'shop')} className={`text-sm font-mono tracking-widest font-bold transition-colors ${activeSection === 'shop' ? 'text-accent-ink' : 'text-foreground hover:text-accent-ink'}`}>
              SHOP
            </Link>
            <Link href="/studio" className="flex items-center gap-2 text-sm font-mono tracking-widest font-bold text-foreground hover:text-studio transition-colors">
              <Wand2 size={16} /> STUDIO
            </Link>
            <Link href="/about" className="text-sm font-mono tracking-widest font-bold text-foreground hover:text-accent-ink transition-colors">
              ABOUT
            </Link>
          </div>

          <div className="hidden md:flex items-center space-x-6 text-foreground justify-end">
            
            <div className="relative flex items-center">
              {isSearchOpen && (
                <form onSubmit={handleSearch} className="absolute right-8 top-1/2 -translate-y-1/2 flex items-center">
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search drops..." 
                    autoFocus
                    className="bg-ink-900 border border-accent-ink/50 text-foreground text-xs font-mono px-3 py-1.5 rounded-none focus:outline-none focus:border-accent-ink w-48 transition-all"
                  />
                </form>
              )}
              <button onClick={() => setIsSearchOpen(!isSearchOpen)} className="hover:text-accent-ink transition-colors z-10" title="Search">
                 <Search size={20} />
              </button>
            </div>

            {/* THEME TOGGLE */}
            <ThemeToggle />

            <Link href={user ? "/account" : "/login"} className={`transition-colors ${user ? 'text-green-600 dark:text-green-400 hover:text-green-500' : 'hover:text-accent-ink'}`} title="Account">
               <User size={20} />
            </Link>

            <Link href="/wishlist" className="relative group">
              <Heart className="w-5 h-5 text-foreground hover:text-accent-ink transition-colors" />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-accent text-black text-[9px] font-black w-4 h-4 flex items-center justify-center rounded-full shadow-[0_0_10px_rgba(240,200,8,0.3)]">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button onClick={openCart} className="hover:text-accent-ink transition-colors relative" title="Cart">
               <ShoppingCart size={20} />
               {mounted && itemCount > 0 && (
                 <span className="absolute -top-2 -right-2 bg-accent text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                   {itemCount}
                 </span>
               )}
            </button>
          </div>

          {/* MOBILE NAV ICONS */}
          <div className="md:hidden flex items-center justify-end gap-3 sm:gap-5 text-foreground">
            <ThemeToggle />
            <Link href="/wishlist" className="hover:text-accent-ink">
              <Heart size={20} />
            </Link>
            <button onClick={openCart} className="hover:text-accent-ink relative">
               <ShoppingCart size={20} />
               {mounted && itemCount > 0 && (
                 <span className="absolute -top-2 -right-2 bg-accent text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                   {itemCount}
                 </span>
               )}
            </button>
            <button onClick={() => setIsOpen(!isOpen)} className="text-accent-ink">
              {isOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="md:hidden bg-background border-b border-accent-ink/20 px-4 pt-2 pb-6 space-y-4 shadow-2xl absolute w-full left-0 top-[100%] transition-colors duration-500">
          
          <form onSubmit={handleSearch} className="flex w-full mt-4">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..." 
              className="bg-ink-900 border border-ink-700 text-foreground text-sm font-mono px-4 py-2 w-full focus:outline-none focus:border-accent-ink"
            />
            <button type="submit" className="bg-accent text-black px-4 font-bold"><Search size={18} /></button>
          </form>

          <div className="flex flex-col space-y-5 mt-4">
            <Link href="/#hero" onClick={(e) => handleNavClick(e, 'hero')} className={`font-mono uppercase text-sm font-bold tracking-widest ${activeSection === 'hero' ? 'text-accent-ink' : 'text-foreground'}`}>HOME</Link>
            <Link href="/#shop" onClick={(e) => handleNavClick(e, 'shop')} className={`font-mono uppercase text-sm font-bold tracking-widest ${activeSection === 'shop' ? 'text-accent-ink' : 'text-foreground'}`}>SHOP</Link>
            <Link href="/studio" onClick={() => setIsOpen(false)} className="text-studio font-mono uppercase text-sm font-bold tracking-widest flex items-center gap-3">
              <Wand2 size={18}/> AI STUDIO
            </Link>
            <Link href="/about" onClick={() => setIsOpen(false)} className="text-foreground hover:text-accent-ink font-mono uppercase text-sm font-bold flex items-center gap-3">
              <Info size={18}/> ABOUT US
            </Link>
            
            <hr className="border-foreground/10 my-2" />
            
            <Link href={user ? "/account" : "/login"} onClick={() => setIsOpen(false)} className={`font-mono uppercase text-sm font-bold flex items-center gap-3 ${user ? 'text-green-600 dark:text-green-400' : 'text-foreground hover:text-accent-ink'}`}>
              <User size={18}/> {user ? "MY ACCOUNT" : "LOGIN"}
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}