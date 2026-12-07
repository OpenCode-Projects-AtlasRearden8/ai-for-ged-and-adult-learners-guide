# Back to Study

A warm, practical beginner manual for adults returning to study for a GED or community-college placement test while working, parenting, or managing a life that does not pause for homework.

This is not a cram course and it is not a replacement for official test materials. It is a small, repeatable study loop: make a realistic plan, practice with short quizzes, get structured essay feedback, refresh math, and verify important answers against official guides. The language is plain, the pace is humane, and the printable planners are designed for real weeks.

## What is inside

- [Start here](docs/index.md): the 20-minute session, a six-week starter plan, and ground rules for honest AI use.
- [AI study plans](docs/ai-study-plans.md): copy-paste planning prompts, shift-worker and parent examples, and recovery plans for missed weeks.
- [Practice quizzes](docs/practice-quizzes.md): retrieval routines, subject-specific quiz prompts, and a wrong-answer log.
- [Essay feedback](docs/essay-feedback.md): a four-part writing check, a feedback prompt, an annotated sample response, and revision passes.
- [Math refresher](docs/math-refresher.md): arithmetic, fractions, percents, algebra, geometry, data, and a 20-question practice set with answers.
- [Verify answers](docs/verify-answers.md): a source hierarchy and a five-minute routine for checking AI claims against official test guides.
- [Planners and logs](docs/planners-and-logs.md): how to use the printable weekly planner and confidence log, including low-energy weeks and test-week logistics.
- [Low-cost resources](docs/low-cost-resources.md): official test sites, free learning sites, library and local programs, and scam-avoidance tips.
- [Printable weekly planner](docs/printables/weekly-planner.md) and [printable confidence log](docs/printables/confidence-log.md).

## Usage

Requires Node.js 20 or newer. There are no third-party dependencies, so no install step is needed. The optional `npm run serve` preview uses Python 3, which is available on most Linux and macOS systems.

```bash
npm test
npm run build
npm run serve
```

Then open <http://localhost:8000> in a browser. To use the generated static site without a server, open `site/index.html` directly. To print the planner or confidence log, open the printable page in the browser and use the browser's Print command or the page's Print button.

Run the offline test suite before publishing changes:

```bash
npm test
```

The test command builds the site, checks every local link, confirms the documentation word count and required sections, and validates the license and README requirements. It does not use the network.

## Project layout

```text
docs/                 Markdown source for the manual and printables
static/style.css      Shared styles, including print styles
build.mjs             Offline static-site generator
site/                 Generated HTML site (rebuilt by npm run build)
test/                 Node test runner checks
```

## Privacy and scope

The manual does not collect data, require accounts, or call external APIs. It explains how to use AI tools carefully, including privacy rules and verification habits. Test rules, prices, and placement policies change. Confirm current requirements with the official test provider, your state adult education office, or the college testing center. This guide is educational and is not legal, medical, or enrollment advice.

## License

MIT License. Copyright (c) 2026 Asdale Dynamics, LLC.

This project is published by [Asdale Dynamics, LLC](https://dylanasdale.github.io/), which focuses on beginner-friendly AI education and practical tools. See [LICENSE](LICENSE) for the full text.
