# Yacaré Design System — P3.39

## Scope and principles

- Tokens live in `src/app/globals.css` and are exported to Tailwind v4 using `@theme inline`.
- Light mode is the default. `.dark` is an **opt-in** palette; user theme persistence and automatic application throughout the app remain future work.
- Semantic UI primitives live in `src/components/ui`; avoid new hardcoded colors and company-specific forks.
- Keep existing permission checks, routes, service layer and domain validation unchanged.

## Tokens

| Token | Meaning |
| --- | --- |
| `background` | Page canvas |
| `surface`, `surface-raised`, `surface-subtle` | Cards, forms, menus |
| `foreground`, `muted` | Primary / secondary text |
| `border` | Borders and dividers |
| `primary`, `primary-hover`, `primary-foreground` | Interactive primary actions |
| `success`, `success-soft` | Positive states |
| `warning`, `warning-soft` | Warning states |
| `danger`, `danger-soft` | Destructive actions |
| `focus` | Keyboard focus indicators |

Example: `bg-surface text-foreground border-border`. Existing CSS patterns: `ds-panel`, `ds-field`, `ds-table`.

## Component API

- `Button`: `intent=primary|secondary|ghost|danger`, `size=sm|md|lg`, `loading` and native disabled handling.
- `Input`, `Select`, `Textarea`: native attributes, error via `aria-invalid`.
- `Table`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell`, `TableCell`: native table semantics.
- `Badge`: `tone=neutral|success|warning|danger`.
- `Tabs`: controlled selected value; caller renders its panel.
- `EmptyState`, `Skeleton`: reusable empty/loading states.
- `Dialog`, `Drawer`: Escape/backdrop dismissal; **focus trap and inert background are not yet implemented**. Do not use for sensitive interactions until accessibility hardening.
- `ToastProvider`, `useToast`: opt-in provider, dismissible messages; not automatically mounted globally.

## Typography, spacing and behavior

- Geist font variables remain supplied by Next.js; use `font-sans` and `font-mono`.
- Default control height 40px, corner radius 12px, Tailwind spacing units.
- Visible keyboard focus via `--focus` and reduced-motion support.

## Initial adoption

- Shared deletion confirmation dialog uses `Button` and semantic colors.
- Operations table uses semantic text/background/border tokens.
- Company Settings uses semantic text/background/border tokens.
- App title, description and language updated.

**Incremental rollout:** legacy modules still contain hardcoded Tailwind color classes. This is a foundation, not a claim of complete migration. Re-test each module as it migrates. No database migration required.

## Verification

Run `npm run design-system:check`, `npx tsc --noEmit`, `npm run build`. Manually inspect Company Settings, Operations table and deletion dialogs on desktop/mobile, including contrast, focus, responsive overflow and destructive actions. The structural check is not a visual regression or contrast audit.
