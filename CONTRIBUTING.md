# Contributing to CuePatch

## Report a problem

Open an issue with your browser and operating system, the steps you took, the output you expected and what happened instead. Include two or three invented captions with the same timing as the problem. Keep private transcripts and unreleased video out of public issues.

## Submit a change

1. Fork the repository and create a branch for one change.
2. Open `index.html` in a browser to try it. Keep the local file workflow working without a build step, network requests or external dependencies.
3. For a timing or parser change, add a small failing case to `captions.test.js` and verify it passes after your fix. Run `node --test captions.test.js` with Node.js 20 or newer.
4. For interface changes, check keyboard navigation, a narrow window, opening an SRT file, saving WebVTT and re-opening the result. Confirm that invalid input clears the previous preview and disables export.
5. Describe the behavior and checks in your pull request.

Useful first contributions include sample files for unusual line endings, clearer error messages, and improved screen reader feedback.
