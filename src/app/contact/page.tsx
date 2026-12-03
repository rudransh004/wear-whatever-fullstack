// src/app/contact/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Clock, ArrowRight } from "lucide-react";
import { sendContactEmail } from "../actions/contact"; // NEW: Import your secure backend action

export default function ContactPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // REAL form submission engine
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Package the form data automatically
    const formData = new FormData(e.currentTarget);
    
    // Dispatch to the Next.js Server Action
    const result = await sendContactEmail(formData);

    setIsSubmitting(false);
    
    if (result.success) {
      setIsSubmitted(true);
    } else {
      alert(result.error || "Transmission failed. Please check your connection or email us directly.");
    }
  };

  return (
    <main className="min-h-screen bg-void text-ink-400 selection:bg-accent selection:text-black pt-32 pb-24 overflow-x-hidden">
      
      {/* Background Grid */}
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none z-0"></div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        
        {/* Header */}
        <div className="mb-16">
          <div className="w-8 h-[1px] bg-accent mb-6"></div>
          <h1 className="text-5xl md:text-7xl font-black text-foreground uppercase italic tracking-tighter leading-none">
            COMMUNICATIONS <br />
            <span className="text-transparent [-webkit-text-stroke:2px_rgba(255,255,255,0.8)]">UPLINK</span>
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24">
          
          {/* LEFT: Information & Quick Routing */}
          <div className="flex flex-col space-y-12">
            
            <p className="text-lg leading-relaxed text-ink-300 font-sans max-w-md">
              Need assistance? Our support team operates from the void to resolve your inquiries. Please allow 24-48 hours for a response to all queries.
            </p>

            <div className="space-y-8 font-mono text-sm uppercase tracking-widest">
              {/* Email */}
              <div className="flex items-start gap-4">
                <Mail className="text-accent-ink w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="text-ink-500 mb-1 text-[10px]">Direct Inbox</p>
                  <a href="mailto:support.wearwhatever@gmail.com" className="text-foreground hover:text-accent-ink transition-colors font-bold">
                    support.wearwhatever@gmail.com
                  </a>
                </div>
              </div>

              {/* Hours */}
              <div className="flex items-start gap-4">
                <Clock className="text-accent-ink w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="text-ink-500 mb-1 text-[10px]">Operating Hours</p>
                  <p className="text-foreground font-bold">MON - FRI / 10AM - 6PM (IST)</p>
                </div>
              </div>

              {/* HQ */}
              <div className="flex items-start gap-4">
                <MapPin className="text-accent-ink w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="text-ink-500 mb-1 text-[10px]">Headquarters</p>
                  <p className="text-foreground font-bold">231, Diputy Gunj, Bulandshahr-203001, Uttar Pradesh, India</p>
                </div>
              </div>
            </div>

            {/* Quick Routing (Support Deflection) */}
            <div className="pt-8 border-t border-foreground/10">
              <h3 className="text-accent-ink font-mono text-[10px] uppercase tracking-[0.2em] mb-4">Self Service</h3>
              <div className="flex flex-col space-y-3">
                <Link href="/orders" className="group flex items-center justify-between border border-foreground/10 p-4 hover:border-accent-ink transition-colors">
                  <span className="font-mono text-xs text-foreground uppercase tracking-widest font-bold">Track Your Order</span>
                  <ArrowRight className="w-4 h-4 text-ink-600 group-hover:text-accent-ink transition-colors group-hover:translate-x-1" />
                </Link>
                <Link href="/refund" className="group flex items-center justify-between border border-foreground/10 p-4 hover:border-accent-ink transition-colors">
                  <span className="font-mono text-xs text-foreground uppercase tracking-widest font-bold">Returns & Exchanges</span>
                  <ArrowRight className="w-4 h-4 text-ink-600 group-hover:text-accent-ink transition-colors group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

          </div>

          {/* RIGHT: The Brutalist Form */}
          <div>
            {isSubmitted ? (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center border border-accent-ink/30 bg-accent/5 p-8 text-center animate-in fade-in zoom-in duration-500">
                <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mb-6">
                  <Mail className="text-black w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black text-foreground uppercase italic tracking-tighter mb-2">Message Transmitted</h3>
                <p className="font-mono text-xs text-ink-400 uppercase tracking-widest leading-relaxed">
                  We have received your signal. Our team will contact you within 24-48 hours.
                </p>
                <button 
                  onClick={() => setIsSubmitted(false)}
                  className="mt-8 text-[10px] font-mono text-accent-ink hover:text-foreground uppercase tracking-[0.2em] underline underline-offset-4"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col">
                    <label className="text-[10px] font-mono text-ink-500 uppercase tracking-widest mb-2">Name</label>
                    {/* ADDED: name="name" */}
                    <input 
                      type="text" 
                      name="name"
                      required
                      className="bg-transparent border-b border-foreground/20 pb-2 text-foreground font-mono text-sm focus:outline-none focus:border-accent-ink transition-colors rounded-none" 
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[10px] font-mono text-ink-500 uppercase tracking-widest mb-2">Email</label>
                    {/* ADDED: name="email" */}
                    <input 
                      type="email" 
                      name="email"
                      required
                      className="bg-transparent border-b border-foreground/20 pb-2 text-foreground font-mono text-sm focus:outline-none focus:border-accent-ink transition-colors rounded-none" 
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <label className="text-[10px] font-mono text-ink-500 uppercase tracking-widest mb-2">Subject</label>
                  {/* ADDED: name="subject" */}
                  <select 
                    name="subject"
                    required 
                    defaultValue=""
                    className="bg-transparent border-b border-foreground/20 pb-2 text-foreground font-mono text-sm focus:outline-none focus:border-accent-ink transition-colors appearance-none rounded-none cursor-pointer"
                  >
                    <option value="" disabled className="text-ink-500 bg-void">Select an inquiry type...</option>
                    <option value="order" className="bg-void">Order Status / Tracking</option>
                    <option value="return" className="bg-void">Returns & Exchanges</option>
                    <option value="product" className="bg-void">Product Inquiry / Sizing</option>
                    <option value="collab" className="bg-void">Press & Collaborations</option>
                  </select>
                </div>

                <div className="flex flex-col">
                  <label className="text-[10px] font-mono text-ink-500 uppercase tracking-widest mb-2">Order ID (Optional)</label>
                  {/* ADDED: name="orderId" */}
                  <input 
                    type="text" 
                    name="orderId"
                    placeholder="e.g. ord_123456789"
                    className="bg-transparent border-b border-foreground/20 pb-2 text-ink-300 font-mono text-sm focus:outline-none focus:border-accent-ink transition-colors rounded-none placeholder:text-ink-700" 
                  />
                </div>

                <div className="flex flex-col">
                  <label className="text-[10px] font-mono text-ink-500 uppercase tracking-widest mb-2">Message</label>
                  {/* ADDED: name="message" */}
                  <textarea 
                    name="message"
                    required
                    rows={4}
                    className="bg-transparent border-b border-foreground/20 pb-2 text-foreground font-mono text-sm focus:outline-none focus:border-accent-ink transition-colors resize-none rounded-none" 
                  ></textarea>
                </div>

                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="group relative w-full flex justify-center py-5 bg-accent text-black font-mono text-sm font-black uppercase tracking-[0.2em] overflow-hidden transition-all hover:-translate-y-1 shadow-[0_0_20px_rgba(240,200,8,0.15)] hover:shadow-[0_0_40px_rgba(240,200,8,0.3)] disabled:opacity-50 disabled:cursor-not-allowed mt-4"
                >
                  <div className="absolute inset-0 h-full w-0 bg-foreground transition-all duration-300 ease-out group-hover:w-full z-0"></div>
                  <span className="relative z-10 flex items-center gap-3">
                    {isSubmitting ? "TRANSMITTING..." : "SEND MESSAGE"}
                  </span>
                </button>

              </form>
            )}
          </div>

        </div>
      </div>
    </main>
  );
}