import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const read = (path) => readFileSync(path, "utf8");

const root = read("src/app/layout.tsx");
const dashboard = read("src/app/dashboard/layout.tsx");
const profile = read("src/components/user-profile/user-profile-client.tsx");
const theme = read("src/components/theme/theme-controller.tsx");
const css = read("src/app/globals.css");

// The pre-paint bootstrap belongs in the root layout, not in the dashboard.
assert.match(root, /themeBootstrap/, "Root layout must define the pre-paint theme bootstrap.");
assert.match(root, /suppressHydrationWarning/, "Root HTML must allow its theme attributes to be initialized before hydration.");
assert.match(root, /dangerouslySetInnerHTML=\{\{\s*__html:\s*themeBootstrap\s*\}\}/, "Root layout must render the theme bootstrap.");
// P5.48 shares one request-scoped workspace snapshot between tenant resolution and the layout.
// Verify the preference still flows into the controller without reintroducing a DB round trip.
const workspace = read("src/modules/companies/user-workspace-snapshot.ts");
assert.match(dashboard, /getUserWorkspaceSnapshot\(session\.user\.id\)/, "Dashboard must load the request-scoped user workspace.");
assert.match(dashboard, /currentUser\?\.preference\?\.theme/, "Dashboard must derive theme from the saved preference.");
assert.match(dashboard, /<ThemeController initialTheme=\{userTheme\}/, "Dashboard must pass the resolved theme to ThemeController.");
assert.match(workspace, /UserPreference/, "Workspace snapshot must query saved user preferences.");
assert.match(workspace, /pref\.\"theme\"/, "Workspace snapshot must read the saved theme value.");
assert.match(dashboard, /ThemeController/, "Dashboard must synchronize the authenticated user's theme.");
assert.doesNotMatch(dashboard, /<script\b/i, "Dashboard must not render the pre-paint script during client navigation.");

assert.match(profile, /applyThemePreference/);
assert.match(theme, /matchMedia/);
assert.match(theme, /addEventListener\("storage"/);
assert.match(css, /:root\.dark \.bg-white/);
assert.match(css, /@media print/);
assert.ok(css.includes("--success-soft") && css.includes("--danger-soft"));

console.log("P3.41 dark-mode structural checks: OK");
