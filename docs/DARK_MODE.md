# P3.41 — Dark Mode

## Theme preference

`UserPreference.theme` (P3.36) is the source of truth: `system`, `light`, `dark`. No Prisma migration is required.

The server reads this value in `DashboardLayout` and emits a small early inline script before the dashboard markup. The root layout has a cached browser preference bootstrap, so navigating/reloading doesn't flash the previous theme; the signed-in user's DB preference takes precedence within the dashboard. `ThemeController` reacts to OS theme changes while `system` is selected, and synchronizes changes between tabs. On profile save, the newly persisted choice is applied immediately. Storage is an optimization, not authorization.

## Design system

Tokens from P3.39 switch under `.dark`. A compatibility stylesheet maps common legacy Tailwind colors in dark mode until each module is migrated to semantic tokens. **Do not use the bridge as the design pattern for new modules.** Strong brand CTA colors remain legible, and semantic status colors remain distinct.

## Printed documents

Theme is UI-only. React-PDF documents and file exports do not inherit DOM class `.dark`. CSS print mode explicitly uses light tokens. Review browser print and any DOM screenshots as separate tests before publication.

## Functional QA

1. Open `/dashboard/profile`, choose Claro, save, refresh and sign in again.
2. Repeat with Oscuro, verify navigation, modules, dialogs, form controls, tables, status badges, charts, and 500+ rows where possible.
3. Choose Sistema, change OS preference while the page is open; verify immediate response.
4. Ensure there is no noticeable flash on refresh and direct route navigation (test a fresh browser/device as well).
5. Verify other user preference remains independent when using the same browser, then switch back.
6. Export PDF/CSV/XLSX in dark mode and verify exported content remains unchanged; verify print output.
7. Test mobile, focus indicators, validation errors, overlay layers and scrolling.

## Limits / risks

This is a broad compatibility bridge, not proof that every older screen is accessible in dark mode. Hard-coded arbitrary Tailwind values, chart palettes and third-party widgets require visual QA. First load from another device can briefly show the cached theme before the server-provided user preference takes over. Review before marking the strict no-flash criterion complete.
