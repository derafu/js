/**
 * The `test` of Playwright for the specs. When the coverage is measured
 * (`npm run coverage`, which sets `COVERAGE`), it also records what the pages
 * run of the scripts.
 */
import { test as base } from '@playwright/test';
import { CoverageReport } from 'monocart-coverage-reports';
import config from '../mcr.config.mjs';

export { expect } from '@playwright/test';

export const test = base.extend({
    page: async ({ page }, use) => {
        if (!process.env.COVERAGE) {
            await use(page);

            return;
        }

        await page.coverage.startJSCoverage({ resetOnNavigation: false });
        await use(page);
        // A page that ran no script has nothing to add.
        const coverage = await page.coverage.stopJSCoverage();
        if (coverage.length > 0) {
            await new CoverageReport(config).add(coverage);
        }
    },
});
