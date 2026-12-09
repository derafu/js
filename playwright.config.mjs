import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: 'tests/specs',
    fullyParallel: true,
    use: {
        baseURL: 'http://127.0.0.1:8770',
        // The tests read what the scripts copy and paste.
        permissions: ['clipboard-read', 'clipboard-write'],
    },
    projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
    webServer: {
        command: 'node tests/server.mjs',
        url: 'http://127.0.0.1:8770/package.json',
        reuseExistingServer: false,
    },
});
