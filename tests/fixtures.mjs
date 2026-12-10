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
        // Each dialog says when it has been shown (see dialogButton()).
        await page.addInitScript(() => {
            document.addEventListener('shown.bs.modal', event => event.target.setAttribute('data-shown', ''));
        });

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

/**
 * A button of the dialog of bootbox (`accept` or `cancel`), once the dialog has
 * been shown: Bootstrap does not hide a dialog that is still coming in, so a
 * click during its transition (which a slow machine gives) leaves it open.
 */
export function dialogButton(page, button) {
    return page.locator(`.bootbox[data-shown] .bootbox-${button}`);
}
