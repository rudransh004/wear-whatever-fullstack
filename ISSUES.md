# Wear Whatever: issue list (audit 2026-12-03)

Fix one at a time, top to bottom. Tick `[x]` when done.
✅ = confirmed by running the app; 📖 = confirmed by reading the code.

## What already works
- Production build and TypeScript checks pass.
- Database, Supabase auth (Google and email) and the Groq key all work.
- CSP nonces are applied correctly, so every page runs its JavaScript.
- AI chat code matches the installed AI SDK versions.
- The PayU and Cashfree signature checks are correct, and checkout takes prices from the database, not the browser.

---

## 🔴 Critical: security and money

- [x] **C1. Anyone can open the admin panel** ✅. *Fixed: the cookie now holds a signed, expiring token (`src/lib/admin-auth.ts`).*
  The admin "session" is a cookie with the fixed value `admin_session=verified`. Setting it in devtools opens every `/admin` page: customers, orders, coupons.
  `src/app/admin/layout.tsx:13`, `src/app/admin/actions.ts:23`
- [x] **C2. Admin actions have no login check** 📖. *Fixed: `requireAdmin()` is the first line of all 5 actions, and the unused PATCH route is deleted.*
  Anyone can call these, and server actions are public endpoints:
  - `updateOrderStatus` and `deleteOrder` (`src/lib/actions.ts`)
  - `createCoupon`, `deleteCoupon` and `toggleCouponStatus` (`src/app/admin/coupons/actions.ts`)
  - `PATCH /api/admin/order-status`, which is unused but still works
  Result: an attacker can delete orders, mark orders PAID, or create a 100% coupon.
- [ ] **C3. The PayU failure callback is unauthenticated** 📖
  Anyone can POST an order id and turn a PAID order into FAILED, because there is no hash check and no check of the current status. It also redirects to `/cart`, which doesn't exist, so failed payments land on a 404.
  `src/app/api/payu/failure/route.ts`
- [ ] **C4. Percentage coupons break checkout** 📖
  15% off ₹999 = 149.85. The money columns are `Int`, so creating the order fails and the customer can't pay.
  `src/app/api/checkout/route.ts:36`, `prisma/schema.prisma:51-54`
- [ ] **C5. The admin passcode is committed to git** 📖
  It appears in `steps.txt:7` and in `wishlistFeature.xml`. Rotate `ADMIN_PASSCODE` and remove it from these files.
- [ ] **C6. Open redirect after login** 📖
  `?next=@evil.com` sends users to another site.
  `src/app/auth/callback/route.ts:34`

## 🟠 High: features that don't work

- [ ] **H1. AI Studio images can't display** 📖
  The image URL is `http://127.0.0.1:8188`. The CSP blocks http images, and on Vercel that address isn't ComfyUI. The credit is charged anyway. Studio's "Add to Cart ₹2,499" is a plain div with no action, and "Remove Background" does nothing.
  `src/app/api/generate/route.ts:52`, `src/app/studio/page.tsx:311`
- [ ] **H2. Order statuses are muddled** 📖
  - Orders are created as "Processing" before payment, so admin can "ship" unpaid orders.
  - PAID orders skip Shipped.
  - Dashboard revenue only covers the last 10 orders and includes unpaid and failed ones.
  - Success callbacks can overwrite SHIPPED or DELIVERED orders back to PAID.
  `schema.prisma:57`, `StatusUpdateButton.tsx:12`, `admin/page.tsx:7`, `payu/success`, `webhook/cashfree`
- [ ] **H3. The order-success page always says "Payment Verified"** 📖
  It shows this even when verification failed. Its "continue" link goes to `/shop`, which is a 404.
  `src/app/order-success/page.tsx:16,65`
- [ ] **H4. The chosen size is lost in orders** 📖
  1×S plus 1×M is saved as "2× shirt" with no sizes, because `OrderItem` has no size field.
- [ ] **H5. Logged-in users may have no database row** 📖
  Password login never creates the Prisma `User`, and sync errors are swallowed. Those users then fail on wishlist, review and checkout with a foreign-key error.
  `src/app/login/actions.ts`, `src/app/auth/callback/route.ts`
- [ ] **H6. The cart is emptied before payment** 📖
  If the customer cancels at PayU, their cart and coupon are gone.
  `src/app/checkout/page.tsx:76`
- [x] **H7. The navbar renders twice** ✅. *Fixed: removed the per-page `<Navbar />` from 9 pages.*
  Nine pages add their own `<Navbar />` on top of the one in the layout.
- [x] **H8. The theme is broken in light mode** ✅. *Fixed: full dark/light theme system (tokens in `globals.css`, next-themes, `ThemeToggle`); dark is the default.*
  On a light-mode device the navbar turns white on the black site. The theme toggle does nothing, because `ThemeProvider` is imported but never used.
  `src/app/layout.tsx:14`, `globals.css:10,26`
- [ ] **H9. Brand fonts are blocked** ✅
  The CSP blocks the Google Fonts and cdnfonts stylesheets, so DM Sans and Newsflash BB never load.
  `globals.css:1`, `about/about.css:1`
- [ ] **H10. Admin login can be brute-forced, and logout doesn't work** 📖
  There is no rate limit on passcode attempts. "Terminate Session" is just a link, and the cookie stays valid for 24 hours.

## 🟡 Medium

- [ ] **M1. The coupon total in the browser can differ from what PayU charges** 📖
  The minimum cart value isn't re-checked when items change, and totals can show decimals.
- [ ] **M2. AI chat credits are mishandled** 📖
  The credit is taken before validation, and the deduction isn't atomic. Errors such as "out of credits" are never shown in the chatbot.
- [ ] **M3. No bot protection** 📖
  - The contact form has no rate limit or CAPTCHA.
  - Turnstile isn't actually implemented, despite the last commit message.
  - The rate limiter is in-memory, so it barely works on Vercel.
- [ ] **M4. Reviewer emails are sent to the browser on product pages** 📖
  Only the part before @ is shown, but anyone can scrape the full emails from the page data.
- [ ] **M5. The wishlist heart can lie** 📖
  A failed save still shows as filled. After logout, the old hearts stay filled.
- [ ] **M6. The cart fallback image is missing** ✅
  The code uses `/blank-image.png`, but the file is named `blank-image.png.png`.
- [ ] **M7. The cart drawer's open state is saved** 📖
  This causes a hydration mismatch, and the cart pops open on reload.
  `src/lib/store.ts:124`
- [ ] **M8. The HOME link does nothing on the home page** ✅
  It points to `/#hero`, and no element has that id. Also, "Track Order" shows "not found" to logged-out users.
- [ ] **M9. More than 10 of one product fails with a generic "Payment Gateway Error"** 📖
- [ ] **M10. Image config issues** 📖
  `remotePatterns` with `hostname: '**'` turns `/_next/image` into an open image proxy. Every product image is marked `priority`, which slows page load.
- [ ] **M11. Cashfree is half wired** 📖
  It is never called from checkout, and `lib/cashfree.ts` hardcodes SANDBOX. Pick one gateway.
- [ ] **M12. `prisma/seed.ts` deletes all products** 📖
  That wipes wishlists and reviews and orphans order items. Don't run it until it is fixed.
- [x] **M13. Random values during render in `HeroGallery.tsx:275-288`** 📖. *Fixed: the particle layout is generated once, after mount.*
  `Math.random()` runs during render, which risks a hydration mismatch.

## ⚪ Low and cleanup

- [ ] **L1. `npm run lint` is broken** ✅
  `next lint` was removed in Next 16. ESLint itself reports 83 errors, mostly unescaped quotes, `any` and unused variables.
- [ ] **L2. Prisma setup is out of date**
  The CLI is 7.8 but the client and adapter are 7.3. The `driverAdapters` preview flag is deprecated.
- [ ] **L3. Dependency cleanup**
  - Remove unused packages: `@studio-freight/react-lenis` (deprecated), `resend`, `zod`, `@cashfreepayments/cashfree-js`, `ts-node`.
  - Move `repomix` to devDependencies.
  - `.npmrc legacy-peer-deps` hides peer conflicts.
- [ ] **L4. Stray files**
  `src/app/about/package.json`, `src/app/about/globals.css`, `src/app/WW Symbol.png`, `api/generate/old/`, `wishlistFeature.xml`, about 25 unused images in `public/` (54 MB total).
- [ ] **L5. Small bugs**
  - Account order thumbnails are always a placeholder.
  - `/admin/inventory` crashes if a product has no images.
  - Coupon values like 12.5 fail silently.
  - Legal pages show today's date as the "effective date".
  - The privacy policy claims Google Analytics, which isn't installed.
  - Product cards show a fake strike-through price (`price + 500`).
  - Buttons are nested inside links on product cards.
- [ ] **L6. Wide headings overflow on phone-width screens**
  Seen on `/contact`. Not checked on other pages.
