import prisma from "../../../lib/prisma";
import { notFound } from "next/navigation";
import ProductActions from "../../../components/ProductActions"; 
import PDPGallery from "../../../components/PDPGallery"; 
import ReviewsSection from "../../../components/ReviewsSection";
import { ORDER_STATUS, REVENUE_STATUSES } from "../../../lib/orders";
import { createClient } from "../../../utils/supabase/server"; // NEW IMPORT

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // 1. Fetch Product WITH its verified reviews attached
  const product = await prisma.product.findUnique({
    where: { id: id },
    include: {
      reviews: {
        include: { user: { select: { email: true } } }, // Get the reviewer's email
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!product) notFound();

  // 2. Only what the UI shows goes to the browser: no reviewer emails or user ids in the page data
  //    (the name shown is the part of the email before "@", computed here on the server).
  //    Dates are pre-formatted for hydration safety.
  const formattedReviews = product.reviews.map(rev => ({
    id: rev.id,
    rating: rev.rating,
    comment: rev.comment,
    authorName: rev.user?.email?.split('@')[0] || "Anonymous Entity",
    displayDate: new Intl.DateTimeFormat('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata'
    }).format(new Date(rev.createdAt))
  }));

  // 3. SECURE CHECK: Did THIS user buy THIS product?
  let canReview = false;
  if (user) {
    // Same rule as submitReview: paid orders (and legacy "Processing") only
    const hasBought = await prisma.orderItem.findFirst({
      where: {
        productId: id,
        order: { userId: user.id, status: { in: [...REVENUE_STATUSES, ORDER_STATUS.LEGACY_PROCESSING] } }
      }
    });
    // Check if they already reviewed it so we don't show the form unnecessarily
    const alreadyReviewed = product.reviews.some(r => r.userId === user.id);
    
    if (hasBought && !alreadyReviewed) canReview = true;
  }

  return (
    <main className="min-h-screen bg-void selection:bg-accent selection:text-black pt-24 pb-20 overflow-x-hidden">
      

      <div className="fixed inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none z-0"></div>

      <div className="relative z-10 max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-12 mt-10">
        
        {/* Breadcrumb Tracker */}
        <div className="mb-8 flex items-center gap-4">
           <div className="w-8 h-[1px] bg-accent"></div>
           <p className="text-[10px] md:text-xs text-accent-ink font-mono uppercase tracking-[0.4em]">
             ARCHIVE // {product.category}
           </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start mb-20">
          
          <div className="lg:col-span-7 w-full">
            <PDPGallery images={product.images} productName={product.name} />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-center lg:sticky lg:top-32">
            
            <h1 className="text-5xl md:text-7xl font-black text-foreground mb-4 uppercase italic tracking-tighter leading-[0.85] drop-shadow-xl">
              {product.name}
            </h1>
            
            <p className="text-3xl font-mono text-accent-ink mb-10 tracking-widest">
              ₹{product.price.toFixed(2)}
            </p>
            
            <div className="space-y-4 mb-10 border-b border-foreground/10 pb-10">
              <h4 className="text-accent-ink font-mono text-xs uppercase tracking-[0.2em] flex items-center gap-2">
                <span className="w-2 h-2 bg-accent rounded-full inline-block animate-pulse"></span> Details
              </h4>
              <p className="text-ink-400 text-base md:text-lg leading-relaxed max-w-xl font-sans">
                {product.description}
              </p>
            </div>

            <ProductActions product={product} />
            
            {/* Brutalist Specs Grid */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 border-t border-foreground/10 mt-12 pt-8">
              <div>
                <p className="text-ink-500 font-mono text-[10px] uppercase tracking-widest mb-1">Material</p>
                <p className="text-foreground text-sm font-bold tracking-wide">100% HEAVYWEIGHT COTTON</p>
              </div>
              <div>
                <p className="text-ink-500 font-mono text-[10px] uppercase tracking-widest mb-1">Shipping</p>
                <p className="text-foreground text-sm font-bold tracking-wide">WORLDWIDE EXPRESS</p>
              </div>
              <div>
                <p className="text-ink-500 font-mono text-[10px] uppercase tracking-widest mb-1">Fit</p>
                <p className="text-foreground text-sm font-bold tracking-wide">OVERSIZED / BOXY</p>
              </div>
              <div>
                <p className="text-ink-500 font-mono text-[10px] uppercase tracking-widest mb-1">Care</p>
                <p className="text-foreground text-sm font-bold tracking-wide">MACHINE WASH COLD</p>
              </div>
            </div>

          </div>
        </div>

        {/* INTEGRATED: The Verified Reviews Engine */}
        <ReviewsSection productId={product.id} reviews={formattedReviews} canReview={canReview} />

      </div>
    </main>
  );
}