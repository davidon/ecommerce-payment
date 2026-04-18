---
name: 'Jasmine/Karma Testing Standards'
description: 'Conventions for Angular test files'
applyTo: '**/*.spec.ts'
---
# Testing Standards (Jasmine + Karma)

- One `describe` block per class/component
- Use `beforeEach` for TestBed configuration and fixture creation
- Mock all external services with `jasmine.createSpyObj()`
- Test public API only — don't test private methods directly
- Use `fakeAsync`/`tick` for time-dependent tests (debounce, timer, async validators)
- Use `fixture.detectChanges()` after setting up component inputs
- Test both happy path and error cases for HTTP calls
- Use `HttpClientTestingModule` and `HttpTestingController` for HTTP tests
- Keep test files next to their source files
