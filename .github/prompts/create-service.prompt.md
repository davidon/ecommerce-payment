---
description: 'Create a new Angular service with spec file'
---
# Create Angular Service

Create a new injectable Angular service.

## Input
- **Service name**: ${input:serviceName:Service name (kebab-case, e.g. notification)}
- **Location**: ${input:location:Directory (e.g. services, core, or feature module path)}

## Requirements
1. Create `src/app/${location}/${serviceName}.service.ts`:
   - `@Injectable({ providedIn: 'root' })` unless module-scoped
   - Use `BehaviorSubject` for any state, expose as `Observable` via `.asObservable()`
   - Use `inject()` for dependencies (HttpClient, etc.)
2. Create `src/app/${location}/${serviceName}.service.spec.ts`:
   - Use `TestBed.configureTestingModule()`
   - Mock HTTP with `HttpClientTestingModule` if needed
   - Test observable emissions with `fakeAsync`/`tick`
3. Follow the conventions in `.github/copilot-instructions.md`
