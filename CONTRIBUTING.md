# Contributing to Thinkle

Start with a small example of what a child or parent should be able to do. Use fictional islands and test data throughout. Never include a real playtest report, local path, screenshot of a child, database or credentials in a commit, issue or pull request.

Use Node 24. Run `npm ci`, `npm test`, `npx playwright install chromium` and `npm run smoke`. Smoke tests use an isolated temporary database. Set `CHROME` to an existing compatible Chromium executable if needed. Run `npm audit` and `npm audit --prefix ai` for dependencies. The optional model can be exercised separately with `npm run model`. Keep the dictionary path working without it.

- For translations, keep Dutch storage identifiers stable. Add game text and command aliases to `public/lang-en.js` and dashboard labels to `public/admin-language.js`. Check both languages, narrow screens and long labels.
- For an exercise, describe its maths, a common mistake and what the child can inspect before asking for help. Keep scoring deterministic and add tests for correct, incorrect and skipped answers. Avoid recording new personal data.
- For storage changes, test migration from an existing database, export and recovery. Keep developer capture opt-in. The local development tools under `dev/` are separate from distribution packages.
- Describe the problem, change and checks in your pull request. By contributing you agree to distribute your original work under the project MIT license. Credit other authors and include any required notices.

Maintainers build packages through Check and package on the main branch. Review test results, scan for secrets, verify artifacts and attach the installers with SHA-256 checksums to the matching tag. Release publication is manual.
