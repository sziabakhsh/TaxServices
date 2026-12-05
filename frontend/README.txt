Extract so that "src" merges into your src folder and "public" merges into your public folder (next to src).
Replaces patch-home.zip and patch-home-image.zip. Does not include patch-hero.zip (PageHero.css), which is separate.
Theme switch: the logo now comes from src/theme/<theme>/brand.ts. Change the import path '../theme/classic/brand'
to '../theme/classic/brand' (in Navbar, Footer, PortalSidebar, StaffPortalLayout, AuthLayout) together with the CSS imports.


Patch: service pages (data-driven template + SEO)
Extract over the project root (folder src merges into src).

NEW:
  src/data/services.ts
  src/components/Seo.tsx
CHANGED:
  src/pages/public/ServiceDetailPage.tsx
  src/pages/public/ServicesPage.tsx
  src/pages/HomePage.tsx
  src/theme/tax-ridge/pages/public/ServiceDetailPage.css
  src/theme/classic/pages/public/ServiceDetailPage.css  (appended only)
  src/theme/tax-ridge/brand.ts, src/theme/classic/brand.ts  (added ogImage)
Not changed: App.tsx, routes, menu, Navbar, Footer, package.json (no new dependency).
Optional: VITE_SITE_URL=https://your-domain in .env.production for canonical / og:url.


Patch: single theme switch (@theme alias)

Extract over the project root: vite.config.ts and tsconfig.app.json go next to package.json,
src merges into src.

HOW TO SWITCH THEME (one place)
  vite.config.ts  ->  const DEFAULT_THEME = 'tax-ridge'   (or 'classic')
  or without editing: VITE_THEME=classic in .env / .env.production, or
  VITE_THEME=classic npm run build.
  Restart `npm run dev` after changing it.

WHAT CHANGED
  - Every import of theme/classic/... or theme/tax-ridge/... (CSS and brand) in src is now
    '@theme/...' (55 files, only the import path changed).
  - vite.config.ts: alias @theme -> src/theme/<active theme>.
  - tsconfig.app.json: paths for @theme (type resolution only; classic and tax-ridge
    brand.ts have the same shape).
  - src/components/portal/PortalSidebar.tsx: removed a stray line "/theme/classic/" that
    broke the file.


Patch: hero content from the customer sample (Home, About, Contact)
Extract over the project: src merges into src.
Changed: src/pages/HomePage.tsx, src/pages/public/AboutPage.tsx, src/pages/public/ContactPage.tsx
Note: based on the patch-theme-switch version (uses @theme/brand).


Patch: Workflow and Contact page content per customer sample
Extract over the project: src merges into src.
Changed: Workflow.tsx, ContactPage.tsx, Workflow.css and ContactPage.css (tax-ridge and classic)
Requires the patch-theme-switch version (@theme alias).
