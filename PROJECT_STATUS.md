# URBAN FADE STUDIO — Project Status & Handoff

**Last updated:** 2026-07-17
**Location:** `C:\Users\Aditya Tiwari\OneDrive\Desktop\CodingFactory\barber studio cook\`

An F1-racing-themed animated website for **Urban Fade Studio** — a unisex barber salon in Malaysia. Dark carbon-navy + racing-blue theme, checkered-flag accents. Reference bar: epic.net / eszterbial.com / lusion.co level of polish.

---

## TECH STACK
- **Vanilla HTML/CSS/JS** — no build step, no framework. Host anywhere (Netlify, GitHub Pages, etc.)
- **GSAP 3.12 + ScrollTrigger** (loaded via CDN) — all animations
- **Real F1 video** in the hero (Three.js 3D car was REMOVED — user didn't like it)
- To run locally: it's a static site. Any static server works (e.g. `npx serve .`). The `.claude/launch.json` uses `npx serve -l 4173 .`

---

## FILE STRUCTURE
```
barber studio cook/
├── index.html          # single-page site, all sections
├── css/style.css       # full F1 theme
├── js/main.js          # ALL interactions (GSAP). No more scene.js
├── assets/
│   ├── f1vid.mp4          # ORIGINAL video backup (2.6MB, has baked-in F1 text)
│   ├── f1vid_scrub.mp4    # USED BY SITE — cropped + graded + all-keyframes (4.6MB)
│   ├── hero-poster.jpg    # poster frame (74KB, first frame of scrub video)
│   └── favicon.svg        # barber-pole favicon
├── .claude/launch.json
└── PROJECT_STATUS.md   # this file
```

---

## SECTIONS (in order)
1. **Preloader** — F1 start-lights sequence (5 red lights → "lights out") + brand badge. Has a 3.5s safety-net timeout.
2. **Nav** — logo (barber pole + wordmark), links, "BOOK PIT STOP" WhatsApp button, mobile burger menu
3. **Hero** — scroll-scrubbed F1 video (see below), headline PRECISION./SPEED./STYLE., CTAs, speedometer, scroll hint, rotating brand-badge watermark
4. **Marquee** — infinite scrolling service names
5. **01 Services** — 4 cards (Haircuts & Fades, Beard Shaping, Hair Coloring, Styling & Blow Dry)
6. **02 Packages** — P3 Qualifying (RM25) / P1 Pole Position (RM55, featured) / P2 Grand Prix (RM120). All PLACEHOLDER prices.
7. **03 Gallery** — pinned horizontal-scroll "highlight reel" (placeholder gradient tiles)
8. **04 Instagram** — links to @urbanfade_studio, placeholder grid
9. **05 Crew/Hiring** — "WE ARE HIRING!" mirrors their recruitment poster + animated stat counters
10. **Contact** — "READY FOR LIGHTS OUT?", phone 019 927 7700, badge stamp, checkered accent
11. **Footer**

---

## HERO VIDEO — THE KEY FEATURE (Apple-style scroll scrub)
- The hero **PINS** to the screen; scrolling drives `video.currentTime` so the F1 car **rotates as you scroll** (scroll down = rotate forward, up = reverse)
- Pin length: `+=250%` of viewport (~2.5 screen-heights of scroll = full car rotation)
- Seeking is lerp-smoothed each frame (direct seeking stutters)
- In the last third of the pin, the headline/hint/speedometer/badge **fade + lift away**, leaving a clean beauty shot before the page releases into Services
- Fallback: if GSAP fails or reduced-motion, video just autoplay-loops

### Video was re-encoded with ffmpeg (ffmpeg is at `C:\ffmpeg-2026-07-16-git-ceabc9b306-full_build\bin\ffmpeg.exe` — NOT on PATH, call it directly):
- `-g 1` all-keyframes → smooth scrubbing (any frame seekable instantly)
- `crop=iw:ih-200:0:200` → cropped top 200px to REMOVE baked-in "F1 PRECISION/SPEED/STYLE" text that was overlapping our headline
- `eq` + `colorbalance` → color grade baked INTO the file (so no CSS filter needed = faster)
- `-an` audio stripped, `+faststart`

---

## LOGO — recreated as inline SVG (NOT a pasted photo)
User provided original vintage barber-pole badge logo. It was rebuilt as **inline SVG `<symbol>`s** (in index.html `<defs>`): `#ufsPole` (barber pole) and `#ufsBadge` (full circular badge with UNISEX·SALOON arc text + URBAN FADE STUDIO wordmark). Uses `currentColor` so it recolors per placement. Appears in: preloader, nav, hero watermark, contact stamp, footer, favicon.

---

## THE 4 BUGS JUST FIXED (this session)
1. **Highlight Reel showing right after car animation** → hero pin was measured after other triggers, throwing off their positions. Fixed with `refreshPriority: 100` + `ScrollTrigger.sort()/refresh()`.
2. **Video's baked text overlapping headline** → cropped off top 200px of video (see ffmpeg above).
3. **Black gap between sections 02 and 03** → gallery was shorter than viewport when pinned. Fixed: `.gallery { min-height: 100svh; display:flex; justify-content:center }`.
4. **Smoothness on low-end devices** → baked grade into video (removed CSS filter/blend-mode); added `html.low-end` detector (≤4 cores or ≤4GB RAM) that halves video seek rate + drops expensive paint effects (scanlines, glows, backdrop-blur, cursor, tilt); merged badge/headline/hint fades into ONE pin onUpdate; scrub loop idles when hero off-screen.

Also added: preloader safety-net timeout (background tabs can stall GSAP ticker).

---

## STILL TODO / PLACEHOLDERS TO REPLACE (real content needed)
- [ ] **Real package prices** (currently placeholder RM25/55/120) — from their Instagram, real packages are: Champion RM79, Performance RM59, Pit Stop RM39, plus 365-day RM365, facial/haircare RM199, and à-la-carte items
- [ ] **Real studio address** + opening hours (currently "Malaysia, coming soon")
- [ ] **Real haircut photos** → replace gradient tiles in Gallery (`.ph` divs) and Instagram grid. Suggest also swapping emoji service icons for SVGs then.
- [ ] Confirm WhatsApp number 0199277700 is correct (currently linked as wa.me/60199277700)
- [ ] Optional: 1080p version of hero video for crisper large screens (current is 720p)
- [ ] Optional: version of video WITHOUT baked-in text, so framing isn't cropped

---

## KNOWN NOTES
- The browser-preview screenshots sometimes time out / read visibilityState:hidden — that's the preview pane backgrounding, NOT a site bug. Animations pause when tab hidden (by design).
- Zero console errors as of last check.
- Instagram: https://www.instagram.com/urbanfade_studio
