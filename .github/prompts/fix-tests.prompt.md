---
description: 'Run and fix failing Jasmine/Karma tests'
---
# Fix Tests

Run the test suite, diagnose failures, and fix them.

## Steps
1. Run `ng test --no-watch --browsers=ChromeHeadless` to see failures
2. For each failure:
   - Read the spec file and the source file it tests
   - Identify root cause (mock missing, async timing, changed API)
   - Fix the test — prefer fixing the test over changing source code
3. Re-run tests to confirm all pass
4. Report what was fixed and why
