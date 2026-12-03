"use client";
import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

export default function PDPGallery({ images, productName }: { images: string[], productName: string }) {
  const [activeIndex, setActiveIndex] = useState(0);

  // Fallback in case a product only has 1 image
  const displayImages = images.length > 0 ? images : ['https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=800'];

  return (
    <div className="flex flex-col-reverse md:flex-row gap-4 h-full w-full">
      
      {/* THUMBNAIL CAROUSEL (Left side on desktop, bottom on mobile) */}
      <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto w-full md:w-24 scrollbar-hide shrink-0 pb-2 md:pb-0">
        {displayImages.map((img, idx) => (
          <button 
            key={idx}
            onClick={() => setActiveIndex(idx)}
            className={`relative w-20 h-24 md:w-full md:h-32 shrink-0 border-2 overflow-hidden transition-all duration-300 ${activeIndex === idx ? 'border-accent-ink opacity-100' : 'border-foreground/10 opacity-50 hover:opacity-80 hover:border-foreground/30'}`}
          >
            <Image
              src={img}
              alt={`${productName} thumbnail ${idx + 1}`}
              fill
              sizes="80px"
              className="object-cover"
            />
            {activeIndex === idx && (
              <motion.div layoutId="active-thumb" className="absolute inset-0 bg-accent/10 pointer-events-none" />
            )}
          </button>
        ))}
      </div>

      {/* MAIN IMAGE DISPLAY */}
      <div className="relative w-full aspect-[4/5] md:aspect-auto md:h-[80vh] bg-ink-900 border border-foreground/10 overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)] group">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeIndex}
            initial={{ opacity: 0, scale: 1.05, filter: "blur(5px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.95, filter: "blur(5px)" }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <Image
              src={displayImages[activeIndex]}
              alt={`${productName} - View ${activeIndex + 1}`}
              fill
              sizes="(max-width: 768px) 100vw, 67vw"
              className="object-cover"
              quality={75}
            />
          </motion.div>
        </AnimatePresence>
      </div>

    </div>
  );
}