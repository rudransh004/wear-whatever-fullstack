# Wear Whatever: issue list (audit 2026-12-03, updated after fixes)

✅ = confirmed by running the app; 📖 = confirmed by reading the code.
`[x]` fixed · `[~]` partly fixed (what's left is noted) · `[ ]` open

## Needs you (can't be done from code)
1. **Rotate `ADMIN_PASSCODE`** (in `.env` and on Vercel). The old one is in git history (C5). Changing it also logs out every admin session.
2. **Add `http://localhost:3050/auth/callback`** to Supabase → Authentication → URL Configuration → Redirect URLs, for local login.
3. **Decide on Cashfree vs PayU** (M11). Checkout only uses PayU; the Cashfree code is unused.
4. **Optional DB migration:** add `size` to `OrderItem` (H4 is handled without one, see below).

## What already works
- Production build and TypeScript checks pass.
- Database, Supabase auth (Google and email) and the Groq key all work.
- CSP nonces are applied correctly, so every page runs its JavaScript.
- The PayU and Cashfree signature checks are correct, and checkout takes prices from the database.

---

## 🔴 Critical: security and money

- [x] **C1. Anyone can open the admin panel** ✅. *Fixed: signed, expiring session token (`src/lib/admin-auth.ts`).*
- [x] **C2. Admin actions have no login check** 📖. *Fixed: `requireAdmin()` in all 5 actions; the open PATCH route is deleted.*
- [x] **C3. The PayU failure callback is unauthenticated** ✅. *Fixed: PayU's reverse hash is verified, only orders awaiting payment can become FAILED, and the redirect goes to `/checkout?error=payment_failed`.*
- [x] **C4. Percentage coupons break checkout** 📖. *Fixed: totals are whole rupees via the shared `src/lib/pricing.ts`.*
- [~] **C5. The admin passcode is committed to git** 📖. *Removed from `steps.txt`, and `wishlistFeature.xml` is deleted. **Left:** rotate the passcode, since it's still in git history.*
- [x] **C6. Open redirect after login** 📖. *Fixed: `next` must be a same-site path; tested against `//host`, `/\host`, `@host` and `https://host`.*

## 🟠 High: features that don't work

- [~] **H1. AI Studio images can't display** 📖. *Fixed: the API returns the image as a data URL fetched on the server, and the workflow JSON is bundled. Credits were already refunded on failure. **Left:** the Studio "Add to Cart ₹2,499" button and "Remove Background" are still placeholders, because a custom 1-of-1 product needs a backend design (how it's priced, stored and fulfilled). Not tested end-to-end, since ComfyUI isn't running locally.*
- [x] **H2. Order statuses are muddled** 📖. *Fixed: `src/lib/orders.ts` lifecycle Pending → PAID → Shipped → Delivered / FAILED. New orders start as "Pending". Legacy "Processing" orders (103 exist) remain shippable and can still be marked paid. Admin can only make the next valid step. Revenue counts all paid orders. Payment callbacks can't overwrite shipped or delivered orders. No existing rows were changed.*
- [x] **H3. The order-success page always says "Payment Verified"** ✅. *Fixed: it reads the real status and shows paid, processing, failed or not-verified; the `/shop` link is fixed.*
- [x] **H4. The chosen size is lost in orders** 📖. *Fixed without a schema change: one line per product and size, with the size recorded in the item name ("… (Size M)").*
- [x] **H5. Logged-in users may have no database row** 📖. *Fixed: `ensureDbUser()` runs on password login, checkout, wishlist, reviews and chat.*
- [x] **H6. The cart is emptied before payment** 📖. *Fixed: the cart is cleared only after the order is verified as paid.*
- [x] **H7. The navbar renders twice** ✅. *Fixed.*
- [x] **H8. The theme is broken in light mode** ✅. *Fixed: full dark/light theme system, dark by default.*
- [x] **H9. Brand fonts are blocked** ✅. *Fixed: DM Sans is self-hosted via next/font; the CSP allows `fonts.cdnfonts.com` for Newsflash BB. Also found that the body `font-family` was invalid, so the site had been rendering in the system font; DM Sans now actually applies.*
- [x] **H10. Admin login can be brute-forced, and logout doesn't work** ✅. *Fixed: 8 attempts per 15 minutes per IP, and a real logout (tested).*

## 🟡 Medium

- [x] **M1. The coupon total in the browser can differ from what PayU charges.** *Fixed: shared pricing math, the minimum is re-checked, and a note explains when a coupon doesn't apply.*
- [x] **M2. AI chat credits are mishandled.** *Fixed: validated before charging, atomic charge, refund on model failure, errors shown in the chatbot.*
- [~] **M3. No bot protection.** *Fixed: the contact form validates input and allows 5 messages an hour per IP. **Left:** Turnstile isn't implemented, and the rate limiter is per server instance (needs Upstash or Redis to be reliable on Vercel).*
- [x] **M4. Reviewer emails are sent to the browser.** *Fixed: only the display name is sent.*
- [x] **M5. The wishlist heart can lie.** *Fixed: failed saves roll back, and hearts reset on logout.*
- [x] **M6. The cart fallback image is missing** ✅. *Fixed: the file is renamed to `blank-image.png`.*
- [x] **M7. The cart drawer's open state is saved.** *Fixed: `partialize` keeps only the items and coupon.*
- [x] **M8. The HOME link does nothing / guest "Track Order".** *Fixed: `#hero` exists, and guests are asked to log in.*
- [x] **M9. More than 10 of one product fails with a generic error.** *Fixed: the cart limits 10 per design across sizes, and checkout shows the server's message.*
- [x] **M10. Image config issues.** *Fixed: only Supabase, Unsplash and Pexels are proxied (a random host now gets 400), and there are no more blanket `priority` preloads.*
- [ ] **M11. Cashfree is half wired.** *Business decision: keep PayU only, or finish Cashfree. Note that `lib/cashfree.ts` hardcodes SANDBOX.*
- [x] **M12. `prisma/seed.ts` deletes all products.** *Fixed: it refuses to run unless `ALLOW_DESTRUCTIVE_SEED=yes`.*
- [x] **M13. Random values during render in HeroGallery.** *Fixed.*

## ⚪ Low and cleanup

- [x] **L1. `npm run lint` is broken.** *Fixed (`eslint .`). 73 style errors remain (unescaped quotes, `any`), mostly in untouched code.*
- [ ] **L2. Prisma setup is out of date.** The CLI is 7.8, the client 7.3, and the `driverAdapters` flag is deprecated. Needs an `npm install` and regeneration; not done unattended.
- [ ] **L3. Dependency cleanup.** Unused packages: `@studio-freight/react-lenis`, `resend`, `zod`, `@cashfreepayments/cashfree-js`, `ts-node`; `repomix` should be a devDependency. Changes the lockfile; not done unattended.
- [~] **L4. Stray files.** *Removed the about/ scaffold leftovers, `api/generate/old/` and `wishlistFeature.xml`; moved `WW Symbol.png` to `public/brand/`. **Left:** about 25 unused images in `public/` (your call).*
- [~] **L5. Small bugs.** *Fixed: account thumbnails, the inventory crash, coupon validation, and the legal-page effective date (now 13 June 2026). **Left** (content or business decisions): the privacy policy mentions Google Analytics, which isn't installed; product cards show a fake strike-through price (`price + 500`); buttons are nested inside links on product cards.*
- [x] **L6. Wide headings overflow on phones.** *The About and Contact headings were overflowing because the display font was blocked; with fonts loading they fit. Not re-checked on every page.*

## Also fixed along the way
- **Performance:** the home page loaded 11.8 MB and the shop dot grid used about 75 ms per frame continuously. Now it's 1.95 MB, with about 0.14 ms per animated frame and 0 when idle (WebP banners, lazy images, GPU particles, on-demand canvas).
- **Order tracking:** the "Delivered" progress bar overflowed (step 4 of 4 steps, indexed 0–3).
- **Shop filter:** it now lists every category in the catalogue.
- **Light theme:** yellow buttons kept black text on a dark hover.

## Known local-only quirk
- Running the production build over plain `http://localhost` shows some `ERR_SSL_PROTOCOL_ERROR` requests: the CSP's `upgrade-insecure-requests` asks the browser to use https. The live site is https, so it doesn't apply there.
