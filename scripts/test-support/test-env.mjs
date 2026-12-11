// Imported first by the test helpers: a test file that doesn't choose a server mode runs as the
// tests' own (ILOV3U_ENV=test, server/env.js). Files that test production set ILOV3U_ENV themselves
// before loading any server module.
process.env.ILOV3U_ENV ??= "test";
