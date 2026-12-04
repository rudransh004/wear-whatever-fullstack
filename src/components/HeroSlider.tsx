'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import HoverTitle from './HoverTitle'; 
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight, Zap, ShieldCheck } from 'lucide-react';

export default function HeroSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = [
    {
      id: 1,
      isMasterBrandSlide: true,
      badge: "STYLE WITHOUT PERMISSION",
      subtext: "Algorithmic brutalism meets high-end comfort. Every piece is minted once, uniquely engineered, and delivered to your doorstep.",
      desktopImg: "/banners/slide1.webp",
      mobileImg: "/banners/slide-mobile-1.webp",
      cta1Text: "Enter AI Studio",
      cta1Link: "/studio",
      cta2Text: "Shop Drop 01",
      cta2Link: "/#shop"
    },
    {
      id: 2,
      isMasterBrandSlide: false,
      headline: "ARCHITECTURE AS APPAREL",
      badge: "HEAVYWEIGHT LUXURY",
      subtext: "Crafted with 280+ GSM ultra-premium cotton. Our silhouettes feature a structured, architectural drape that redefines modern streetwear comfort.",
      desktopImg: "/banners/slide2.webp",
      mobileImg: "/banners/slide-mobile-2.webp",
      cta1Text: "Shop the Collection",
      cta1Link: "/#shop",
      cta2Text: "Fabric Specs",
      cta2Link: "/about"
    },
    {
      id: 3,
      isMasterBrandSlide: false,
      headline: "MINTED ONCE, NEVER AGAIN",
      badge: "1-OF-1 GUARANTEE",
      subtext: "We reject the culture of mass-reproduction. The design you generate is locked to your identity—zero reprints, zero mass-market duplication.",
      desktopImg: "/banners/slide3.webp",
      mobileImg: "/banners/slide-mobile-3.webp",
      cta1Text: "Start Minting",
      cta1Link: "/studio",
      cta2Text: "Understand Policy",
      cta2Link: "/terms"
    },
    {
      id: 4,
      isMasterBrandSlide: false,
      headline: "YOUR VISION, OUR CRAFT",
      badge: "AI DESIGN STUDIO",
      subtext: "Transform subjective thought into physical reality. Our proprietary neural node translates your prompts into precision-mapped apparel assets.",
      desktopImg: "/banners/slide4.webp",
      mobileImg: "/banners/slide-mobile-4.webp",
      cta1Text: "Launch Studio",
      cta1Link: "/studio",
      cta2Text: "Learn Pipeline",
      cta2Link: "/about"
    },
    {
      id: 5,
      isMasterBrandSlide: false,
      headline: "JOIN THE VOID",
      badge: "MEMBER VAULT ACCESS",
      subtext: "Secure your place in our creative ecosystem. Join the community pushing the boundaries of algorithmic fashion and artisanal manufacturing.",
      desktopImg: "/banners/slide5.webp",
      mobileImg: "/banners/slide-mobile-5.webp",
      cta1Text: "Create Profile",
      cta1Link: "/login",
      cta2Text: "Explore Drops",
      cta2Link: "/#shop"
    }
  ];

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 7000); // Slightly slower for better readability of the new copy
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  return (
    <div 
      id="hero"
      // All slides share one grid cell, so the hero is at least one screen tall but grows to fit the
      // tallest slide's text instead of clipping it under the ribbon on short (laptop) viewports.
      className="dark relative grid w-full min-h-[calc(100svh-8rem)] md:min-h-[calc(100svh-7rem)] bg-background overflow-hidden select-none font-sans"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {slides.map((slide, idx) => {
        const isActive = currentSlide === idx;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`relative [grid-area:1/1] transition-opacity duration-1000 ease-in-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <picture className="absolute inset-0 z-0">
              <source media="(min-width: 768px)" srcSet={slide.desktopImg} />
              <img
                src={slide.mobileImg}
                alt={slide.badge}
                className="w-full h-full object-cover object-center"
                fetchPriority={idx === 0 ? "high" : "low"}
                decoding={idx === 0 ? "sync" : "async"}
              />
            </picture>
            {/* 40% black overlay == brightness(0.6), but without re-filtering a full-screen image every frame */}
            <div className="absolute inset-0 z-0 bg-black/40 pointer-events-none" />

            <div className="absolute inset-0 bg-gradient-to-t from-background via-void/30 to-transparent z-10" />

            <div className="relative z-20 h-full w-full max-w-7xl mx-auto px-6 md:px-12 flex flex-col justify-end pt-10 md:pt-12 pb-16 md:pb-24">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-foreground/5 border border-foreground/10 mb-4">
                  <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-ink-300">{slide.badge}</span>
                </div>

                {slide.isMasterBrandSlide ? (
                  <div className="flex flex-col gap-0 my-1">
                    <h1 className="text-[clamp(3.5rem,8vw,6.5rem)] font-black tracking-tighter uppercase text-foreground drop-shadow-xl leading-[0.8]">WEAR</h1>
                    <div className="mt-[-8px]"><HoverTitle /></div>
                  </div>
                ) : (
                  <h2 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tighter uppercase text-foreground leading-[0.9] drop-shadow-xl my-2">{slide.headline}</h2>
                )}

                <p className="mt-6 text-ink-400 font-mono text-sm max-w-md leading-relaxed">{slide.subtext}</p>

                <div className="flex flex-wrap items-center gap-4 mt-8">
                  <Link href={slide.cta1Link} className="px-8 py-4 bg-accent hover:bg-foreground hover:text-void text-black font-mono text-xs font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 fill-black" /> {slide.cta1Text}
                  </Link>
                  <Link href={slide.cta2Link} className="px-8 py-4 bg-foreground/5 hover:bg-foreground/10 text-foreground border border-foreground/20 font-mono text-xs font-bold uppercase tracking-widest backdrop-blur-md transition-all active:scale-95">
                    {slide.cta2Text}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      <div className="absolute bottom-6 left-6 z-30 flex items-center gap-2">
        {slides.map((_, idx) => (
          <button key={idx} onClick={() => setCurrentSlide(idx)} className={`h-1.5 transition-all duration-300 rounded-full ${currentSlide === idx ? 'w-10 bg-accent' : 'w-4 bg-foreground/20'}`} />
        ))}
      </div>

      <div className="absolute bottom-6 right-6 z-30 flex items-center gap-2">
        <button onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)} className="w-10 h-10 bg-void/40 hover:bg-accent hover:text-black text-foreground border border-foreground/10 flex items-center justify-center transition-all">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)} className="w-10 h-10 bg-void/40 hover:bg-accent hover:text-black text-foreground border border-foreground/10 flex items-center justify-center transition-all">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}