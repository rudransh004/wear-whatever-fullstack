import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "../../lib/admin-auth";
import { logoutAdmin } from "./actions";
import { LayoutDashboard, ShoppingCart, Package, Users, LogOut, Mail, Tag } from "lucide-react";


// Absolute cache override for Vercel Edge network
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) {
    redirect('/admin-login');
  }

  return (
    <div className="pt-16 md:pt-20 flex-1 w-full bg-void text-foreground flex font-sans">
      
      {/* Persistent Left Sidebar */}
      <aside className="w-64 bg-ink-950 border-r border-foreground/10 flex-col hidden lg:flex shrink-0 sticky top-16 md:top-20 h-[calc(100vh-4rem)] md:h-[calc(100vh-5rem)]">
        <div className="p-6 border-b border-foreground/10 shrink-0">
          <h1 className="font-black italic uppercase tracking-tighter text-2xl leading-none text-foreground">
            WEAR<br />WHATEVER
            <span className="block text-accent-ink text-[10px] font-mono tracking-widest mt-1 not-italic">
              Command Center
            </span>
          </h1>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-xs uppercase tracking-widest">
          <Link href="/admin" className="flex items-center gap-3 p-3 text-ink-400 hover:text-black hover:bg-accent transition-all">
            <LayoutDashboard className="w-4 h-4" /> Overview
          </Link>
          <Link href="/admin/orders" className="flex items-center gap-3 p-3 text-ink-400 hover:text-black hover:bg-accent transition-all">
            <ShoppingCart className="w-4 h-4" /> All Orders
          </Link>
          <Link href="/admin/inventory" className="flex items-center gap-3 p-3 text-ink-400 hover:text-black hover:bg-accent transition-all">
            <Package className="w-4 h-4" /> Inventory
          </Link>
          <Link href="/admin/customers" className="flex items-center gap-3 p-3 text-ink-400 hover:text-black hover:bg-accent transition-all">
            <Users className="w-4 h-4" /> Customers
          </Link>
          <Link href="/admin/marketing" className="flex items-center gap-3 p-3 text-ink-400 hover:text-black hover:bg-accent transition-all">
            <Mail className="w-4 h-4" /> Syndicate Leads
          </Link>
          <Link href="/admin/coupons" className="flex items-center gap-3 p-3 text-ink-400 hover:text-black hover:bg-accent transition-all">
            <Tag className="w-4 h-4" /> Promo Engine
          </Link>
        </nav>

        <div className="p-4 border-t border-foreground/10 shrink-0">
          {/* Real logout: clears the admin session cookie (it used to be a plain link) */}
          <form action={logoutAdmin}>
            <button
              type="submit"
              className="w-full flex items-center gap-3 p-3 text-ink-500 hover:text-red-500 hover:bg-red-500/10 transition-colors font-mono text-xs uppercase tracking-widest"
            >
              <LogOut className="w-4 h-4" /> Terminate Session
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative">
        <header className="lg:hidden h-16 bg-ink-950 border-b border-foreground/10 flex items-center justify-between px-6 shrink-0 sticky top-16 z-20">
          <h1 className="font-black italic uppercase tracking-tighter text-lg text-foreground">Command Center</h1>
          <form action={logoutAdmin}>
            <button type="submit" className="text-red-500" aria-label="Terminate session"><LogOut className="w-5 h-5"/></button>
          </form>
        </header>

        <main className="flex-1 p-4 md:p-10 w-full relative z-10 bg-void">
          {children}
        </main>
      </div>
    </div>
  );
}