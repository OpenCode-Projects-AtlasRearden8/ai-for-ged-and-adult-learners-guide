# Status

## What was built

A complete beginner manual and static website for adults returning to study for a GED or community-college placement test while working. The project includes:

- A specific product gate in `idea.md` with a concrete learner example and a BUILD verdict.
- Eight main Markdown chapters covering the study loop, AI study plans, practice quizzes, essay feedback, math refreshers, answer verification, planners, and low-cost resources.
- Two printable Markdown pages: a weekly planner and a confidence log.
- An offline static-site generator (`build.mjs`) that converts Markdown to accessible HTML, rewrites local links, adds navigation, and copies the shared stylesheet.
- A warm, print-friendly design with mobile layout support, readable tables, math formatting, and a Print button on printable pages.
- A Node test suite that builds the site and checks links, word count, required sections, license text, README usage commands, and unfinished content markers.
- README usage instructions, an MIT license, and this status report.

The eight main chapters contain about 13,700 words by the test's counting method. All ten Markdown documents contain about 14,900 words.

## How to run

Requires Node.js 20 or newer. The optional local preview also uses Python 3, which is already available in this environment.

```bash
npm test
npm run build
npm run serve
```

Open <http://localhost:8000> after `npm run serve`. You can also open `site/index.html` directly in a browser. To print the planner or confidence log, open `site/printables/weekly-planner.html` or `site/printables/confidence-log.html` and use the page's Print button.

## Verification

- `npm test` runs the full offline suite with `node --test`.
- The suite builds all 10 HTML pages from Markdown.
- Every local Markdown link in `docs/` resolves.
- Every local `href` and `src` in the generated site resolves, including navigation, stylesheet, and printable-page links.
- The test suite confirms at least three substantive documents, more than 3,000 total words, and required headings.
- The test suite confirms the exact MIT copyright line and the Asdale Dynamics, LLC credit in the README and site footer.
- The test suite confirms that `README.md` has a Usage section with copy-paste commands.
- The math practice set was reviewed manually; answers and worked steps are included.
- No workflow files, secrets, API keys, or personal data are included.
- The generated site is fully local and makes no network requests.
- A local preview served `site/index.html` and the printable weekly planner with HTTP 200 responses.

Final verification: `npm test` passes 11 of 11 tests.

## Known gaps

- External links to official test providers, free learning sites, and local-service directories were chosen carefully but are not fetched by the offline test suite. Test rules, prices, and URLs can change.
- The manual is educational and is not affiliated with GED Testing Service, HiSET, College Board, or any college. Learners must confirm current requirements with the official provider or local program.
- The site has semantic HTML and print styles, but it has not been audited with a full screen-reader and accessibility toolchain.
- There is no automated spellcheck or grammar linter in the test suite. Content was checked manually and with a system spell checker.
- The project is a static guide and printable toolkit, not an interactive quiz app, account system, or AI integration.
