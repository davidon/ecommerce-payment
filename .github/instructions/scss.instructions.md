---
name: 'SCSS Styling Standards'
description: 'Conventions for SCSS style files'
applyTo: '**/*.scss'
---
# SCSS Standards

- Use SCSS variables for colors, spacing, breakpoints — no magic numbers
- Nest selectors max 3 levels deep
- Use BEM naming convention for custom classes: `block__element--modifier`
- Component styles are scoped via Angular `ViewEncapsulation` (default: Emulated)
- Use `::ng-deep` sparingly and only when overriding third-party component styles
- Media queries: mobile-first, use `min-width` breakpoints
- No `!important` unless overriding third-party library styles
- Keep animation/transition definitions in component SCSS, not global
