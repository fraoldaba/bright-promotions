# Bright Promotions — Project Context & Mobile Fix Specification

## 1. Project Overview
- **Brand:** Bright Promotions (Digital Marketing Agency based in Addis Ababa, Ethiopia)
- **Live Hosting:** Deployed via GitHub (`fraoldaba/bright-promotions`) to **Vercel** (Static HTML/CSS/JS — no build framework).
- **Files in Repository:**
  - `index.html` — Single-page landing page structure
  - `styles.css` — Global design system, responsive breakpoints (`992px`, `768px`, `480px`), 9:16 coverflow video gallery, and footer/form styling
  - `app.js` — Coverflow carousel logic, sticky header, smooth scroll, Ethiopian (`+251`) phone formatting, duplicate lead prevention (`localStorage`), and form validation
  - `assets/logo-green-cropped.png` & `assets/logo-white-cropped.png` — Brand logos
  - `assets/iphone-17-frame.jpg` — Hero phone mockup frame
  - `assets/videos/` — 8 vertical (`9:16`) `.mp4` showcase videos (totaling ~252 MiB / 264 MB)

---

## 2. Design System & Brand Rules (Preserve Strictly)
- **Colors:**
  - Deep Green (Primary): `#083D24` (Hover: `#062E1B`)
  - Bright Yellow (Secondary Accent & Submit CTA): `#FFD000` (Hover: `#EBBF00`)
  - Crisp White: `#FFFFFF`
  - Dark Gray Body Text: `#333333`
- **Typography:** `Poppins` (headings/buttons) and `Inter` (body/UI)
- **Voice & Layout:** Keep the existing visual aesthetic, copy structure, color palette, and desktop 2-column layouts intact while fixing the mobile UX, overflow, scroll target, and video loading issues listed below.

---

## 3. Exact Issues to Fix

### Issue 1: Slow Video Loading on Mobile / Vercel (CRITICAL)
- **Root Cause:** In `index.html`, all 8 `<video class="video-spot-player">` elements currently use `preload="metadata"` with `#t=0.1` on the `<source>` URLs. On mobile connections (e.g., LTE), the browser opens 8 simultaneous HTTP range requests and downloads chunks of all 8 large `.mp4` files (12 MB to 63 MB each) immediately on page load, saturating bandwidth and stalling playback when the user taps Play.
- **Required Fix:**
  1. In `index.html`, change `preload="metadata"` to `preload="none"` on all 8 `<video>` elements and remove `#t=0.1` from the `<source>` `src` attributes so zero video bytes download on initial page load. (The existing `.video-spot-bg--1` through `--8` gradient surfaces will act as clean previews until loaded/played.)
  2. In `app.js` (`initVideoShowcaseCarousel`), load video data **on demand** only for the currently active center slide (`pos === 0`)—e.g., setting `video.preload = 'metadata'` and calling `video.load()` only when a card becomes active (`updateCarousel`) or when the user taps Play (`toggleCardPlayback`).
  3. When navigating away from a playing or preloaded card, pause it and keep off-screen videos unloaded (`preload = 'none'`) so 100% of mobile bandwidth goes to the active video.
  4. Add a subtle loading indicator state (e.g., `.is-loading` class on `.video-spot-card` / `.video-play-btn`) between clicking Play (`waiting` / `loadstart` events) and actual playback (`playing` / `canplay` events) so mobile users get instant visual feedback while buffering.

### Issue 2: Footer & Form Container Overflowing / Shifting Right on Mobile View
- **Root Cause:**
  1. In `index.html`, `<span class="contact-value">brightpromotionsagency@gmail.com</span>` is a long unbroken string inside CSS Grid (`.footer-container` -> `.footer-pitch-col`). Because CSS Grid items default to `min-width: auto`, the email forces `.footer-pitch-col` wider than narrow mobile viewports (`375px`–`430px`), pushing the entire `"Ready to dominate your market?"` section and the `#floatingFormCard` off-center to the right and causing horizontal overflow.
  2. In `styles.css` inside `@media (max-width: 992px)`, `.footer-contact-info` has `align-items: left;` (invalid CSS value; should be `center`).
- **Required Fix (`styles.css`):**
  1. Add `min-width: 0; max-width: 100%;` to `.footer-pitch-col`, `.footer-form-col`, `.contact-item`, and `.contact-text`.
  2. Add `overflow-wrap: anywhere; word-break: break-word;` to `.contact-value` (and reduce `.contact-value` font-size to `0.92rem` on `@media (max-width: 480px)`).
  3. Replace `align-items: left;` with `align-items: center;` inside `@media (max-width: 992px)` for `.footer-contact-info`, and ensure `.floating-form-card` is centered with `width: 100%; max-width: 100%; margin: 0 auto;` on mobile breakpoints (`<= 992px`).
  4. Ensure `html, body` prevent any horizontal page shift (`overflow-x: hidden; width: 100%;`).

### Issue 3: Booking CTAs Scroll to the Pitch Heading Instead of Showing the Full Form
- **Root Cause:** All three CTA buttons (`Book Free Consultation` in the header, `Get your free consultation` in the hero, and `Book a Shoot` above the video showcase) link to `href="#consultation"` (the outer `<footer>` element). On mobile where the pitch and form stack vertically, scrolling to `#consultation` stops at `"Ready to dominate your market?"` and leaves the form below the fold.
- **Required Fix (`index.html` & `app.js`):**
  1. Update `href="#consultation"` on all 3 booking CTA buttons in `index.html` to `href="#floatingFormCard"` so they target the form card directly.
  2. Update `initSmoothScroll()` in `app.js` so that when clicking `#floatingFormCard` (or `#consultation`), it calculates the scroll position cleanly accounting for the sticky header height (`header.offsetHeight + 16`) and centers/fits the full `#floatingFormCard` (from `"Claim Free Consultation"` down through the yellow `"Book Consultation"` submit button) inside the mobile viewport whenever possible.

### Issue 4: Minor Copy & Mobile Touch Polish
- **Typo Fix (`index.html`):** Change `Local Addis Ababa Marketing Specalists` to `Local Addis Ababa Marketing Specialists` in the hero trust pill.
- **Mobile Swipe vs. Tap (`app.js`):** In `initVideoShowcaseCarousel`, ensure touch swipes (`delta > 40`) advance the carousel cleanly without accidentally triggering a click-to-play on the card when the user lifts their finger.