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
