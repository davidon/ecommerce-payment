---
name: 'Angular TypeScript Standards'
description: 'Conventions for Angular TypeScript files'
applyTo: '**/*.ts'
---
# Angular TypeScript Standards

## General
- Use strict TypeScript — no `any` type; use proper interfaces from `models/`
- One class/interface/enum per file
- Use `inject()` function for dependency injection in new code
- Prefer functional guards (`CanActivateFn`) and resolvers (`ResolveFn`) over class-based

## Components
- Component selectors must use `app-` prefix
- Use `OnPush` change detection where possible
- Use `async` pipe in templates for Observables — avoid manual `.subscribe()` in components
- Clean up subscriptions with `takeUntilDestroyed()` (Angular 16+)
- Use `trackBy` functions in all `*ngFor` directives

## Services
- Services are `@Injectable({ providedIn: 'root' })` unless module-scoped
- Use `BehaviorSubject` for state, expose as `Observable` via `.asObservable()`
- Never expose `Subject` directly — only expose the `Observable` side

## RxJS
- Import operators individually: `import { map } from 'rxjs/operators'`
- Prefer `pipe()` chains over nested callbacks
- Use `switchMap` for cancellable requests, `concatMap` for sequential, `mergeMap` for parallel
- Always handle errors with `catchError` in HTTP streams

## Forms
- Prefer Reactive Forms (`FormGroup`, `FormControl`) over Template-driven
- Custom validators in separate files under the feature module
- Show validation errors on blur or submit, not on pristine/untouched fields

## Testing
- Test file lives next to source: `my-component.spec.ts`
- Use `TestBed.configureTestingModule()` with minimal providers
- Mock services with `jasmine.createSpyObj()`
- Test observable output with `fakeAsync`/`tick` or `done` callback
