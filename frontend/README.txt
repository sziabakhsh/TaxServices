Extract so that "src" merges into your src folder and "public" merges into your public folder (next to src).
Replaces patch-home.zip and patch-home-image.zip. Does not include patch-hero.zip (PageHero.css), which is separate.
Theme switch: the logo now comes from src/theme/<theme>/brand.ts. Change the import path '../theme/classic/brand'
to '../theme/classic/brand' (in Navbar, Footer, PortalSidebar, StaffPortalLayout, AuthLayout) together with the CSS imports.
