# Manjushree Biotech website (redesign)

Static site for manjushreebiotech.com.np. No build step; push the folder contents to the repo root.

## Pages
Home · Consultation (ISO / Molecular research / Molecular & genomics diagnostic) · Services (consultation, equipment & pipette calibration, LIMS) · Trading · Research & Development · About · Contact

## Editing content
- **In place:** click *Admin* (top right), log in, click any dashed-outline text to edit, use + Add item / Remove / Edit list, click an "Available now / Planned" badge to flip it, then *Save changes*. Save commits `data.json` (and any uploaded logo) to GitHub via the Cloudflare Worker.
- **Directly:** every page's text lives in `data.json` (`pages.<id>.sections`).
- To launch a service, flip its badge from Planned to Available now.

## Admin Worker (needed for Save)
See `WRANGLER_GUIDE.md`. `wrangler.toml` now points to `GITHUB_REPO = "Manjushreebiotech"` and `ALLOWED_ORIGIN` listing the GitHub Pages test origin and the live domain (comma-separated, scheme + host only, no path). Redeploy the Worker after any change (`npx wrangler deploy`). Remove the github.io entry once you go live.

## Photos and video
Every hero and illustrated card can use your own photo or video instead of the cartoon scene. In Admin mode click *Use my photo* (resized to 1600px and uploaded on Save) or *Use a video* (enter a path such as `images/lab.mp4` after adding the file to the repo's images folder, or a full https link; keep videos under ~10 MB and muted/looping). *Back to illustration* reverts.

## Logo
The seal is your original logo, recoloured (same design). Files: `assets/seal.png` (512px), `assets/seal-256.png`, favicon and apple-touch icon in the root. A higher-resolution original would give a crisper result.

## To check before launch
Email (info@manjushreebiotech.com.np), phone, and the draft scope text for Molecular research consultation, Molecular & genomics diagnostic consultation, equipment support and LIMS.
The contact form opens the visitor's email app (no backend); swap in Formspree or similar later if wanted.

Navigation and motion follow Apexbionet: full-width mega-menu with hover preview panel and page scrim, header that turns from frosted glass to solid teal on scroll, Lenis smooth scrolling, GSAP heading/card reveals (assets/motion.js; GSAP and Lenis are in assets/vendor with their licences). Animations respect prefers-reduced-motion.

Fonts: IBM Plex (SIL OFL, see assets/fonts/LICENSE.txt).
