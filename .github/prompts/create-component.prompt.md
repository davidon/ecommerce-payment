---
description: 'Create a new Angular component with spec file'
---
# Create Angular Component

Create a new Angular component in this project.

## Input
- **Component name**: ${input:componentName:Component name (kebab-case, e.g. product-card)}
- **Module**: ${input:moduleName:Target module (e.g. shared, checkout, merchant-portal)}
- **Change detection**: OnPush (default) or Default

## Requirements
1. Create `src/app/${moduleName}/${componentName}/`:
   - `${componentName}.component.ts` — use `@Component` with `OnPush` change detection
   - `${componentName}.component.html` — template
   - `${componentName}.component.scss` — styles (use SCSS variables)
   - `${componentName}.component.spec.ts` — Jasmine test with TestBed
2. Use `app-` selector prefix
3. Declare the component in the target module
4. Use `inject()` for any dependencies
5. Follow the project conventions in `.github/copilot-instructions.md`
