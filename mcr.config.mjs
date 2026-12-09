/**
 * The coverage of the scripts of `src/` in the browser, where the library runs:
 * V8 measures what the pages of the tests run (see `tests/fixtures.mjs`).
 * `npm run coverage` writes it in `coverage/`. The tests that require the
 * modules in Node check that they work there, and are not measured.
 */
export default {
    name: 'derafu-js',
    outputDir: './coverage',
    reports: ['console-details', 'v8', 'lcovonly'],
    // Only the scripts of the library, as the server of the tests gives them.
    entryFilter: entry => entry.url.startsWith('http') && /\/src\/.+\.js$/.test(entry.url),
    sourcePath: filePath => filePath.replace(/^.*?\b(src\/.+\.js)$/, '$1'),
};
