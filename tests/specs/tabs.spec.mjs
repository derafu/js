import { expect, test } from '../fixtures.mjs';

const TABS = `
    <ul class="nav nav-tabs">
        <li class="nav-item"><a href="#tab1" class="nav-link" id="tab1-tab" data-bs-toggle="tab" aria-controls="tab1">Tab 1</a></li>
        <li class="nav-item"><a href="#tab2" class="nav-link" id="tab2-tab" data-bs-toggle="tab" aria-controls="tab2">Tab 2</a></li>
        <li class="nav-item"><button class="nav-link" id="tab3-tab" data-bs-toggle="tab" data-bs-target="#tab3">Tab 3</button></li>
    </ul>
    <div class="tab-content">
        <div class="tab-pane fade" id="tab1">
            <div class="card" id="tab1_summary-card"><div class="card-header">Summary</div><div class="card-body">One</div></div>
            <div class="card" id="other-card"><div class="card-header">Not of the tab</div></div>
        </div>
        <div class="tab-pane fade" id="tab2">
            <div class="card" id="tab2_details-card"><div class="card-header">Details</div><div class="card-body">Two</div></div>
            <button type="button" id="open" data-bs-toggle="modal" data-bs-target="#dialog" onclick="window.ownClick = (window.ownClick || 0) + 1">Open</button>
        </div>
        <div class="tab-pane fade" id="tab3">
            <form>
                <label for="name" id="name-label" onclick="window.ownLabel = true">Name</label>
                <div class="input-group"><span class="input-group-text">@</span><div class="field"><input id="name"></div></div>
                <label for="it's">Quoted</label><input id="it's">
            </form>
        </div>
    </div>
    <div class="modal fade" id="dialog" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><div class="modal-body">Dialog</div></div></div></div>`;

/** The page with the tabs, and Tabs started with a link in the URL. */
async function open(page, hash = '') {
    await page.goto(`/tests/pages/all.html${hash}`);
    await page.evaluate(html => {
        document.getElementById('fixture').innerHTML = html;
        Tabs.init();
    }, TABS);
}

/** The id of the active tab pane. */
function activePane(page) {
    return page.locator('.tab-pane.active').getAttribute('id');
}

test.describe('Tabs.init()', () => {
    test('opens the first tab when the URL names none', async ({ page }) => {
        await open(page);

        expect(await activePane(page)).toBe('tab1');
    });

    test('opens the tab of the URL', async ({ page }) => {
        await open(page, '#tab3');

        expect(await activePane(page)).toBe('tab3');
    });

    test('opens the tab of the URL and highlights its card', async ({ page }) => {
        await open(page, '#tab2:details');

        expect(await activePane(page)).toBe('tab2');
        await expect(page.locator('#tab2_details-card')).toHaveClass(/border-primary/);
        await expect(page.locator('#tab2_details-card')).toHaveClass(/deeplink-highlight/);
    });

    test('the highlight ends with its animation', async ({ page }) => {
        await open(page, '#tab2:details');

        await expect(page.locator('#tab2_details-card')).toHaveClass(/deeplink-highlight/);
        await expect(page.locator('#tab2_details-card')).not.toHaveClass(/deeplink-highlight|border-primary/, { timeout: 4000 });
    });

    test('opens the modal of the URL', async ({ page }) => {
        await open(page, '#tab2:dialog');

        await expect(page.locator('#dialog')).toBeVisible();
    });

    test('highlights the group of the field of the URL', async ({ page }) => {
        await open(page, '#tab3:name');

        expect(await activePane(page)).toBe('tab3');
        await expect(page.locator('#tab3 .input-group')).toHaveClass(/deeplink-highlight/);
    });

    test('puts the tab that the user opens in the URL', async ({ page }) => {
        await open(page);

        await page.click('#tab2-tab');
        expect(new URL(page.url()).hash).toBe('#tab2');
        await page.click('#tab3-tab');
        expect(new URL(page.url()).hash).toBe('#tab3');
        expect(await activePane(page)).toBe('tab3');
    });

    test('adds to the cards of each tab a link to themselves', async ({ page }) => {
        await open(page);

        await expect(page.locator('#tab1_summary-card .card-header a')).toHaveAttribute('href', '#tab1:summary');
        await expect(page.locator('#other-card a')).toHaveCount(0);

        // The link is an icon of Font Awesome, that the page does not load.
        await page.locator('#tab1_summary-card .card-header a').dispatchEvent('click');
        expect(new URL(page.url()).hash).toBe('#tab1:summary');
        await expect(page.locator('#tab1_summary-card')).toHaveClass(/deeplink-highlight/);
    });

    test('puts the modal that the user opens in the URL, and the button keeps its own click', async ({ page }) => {
        await open(page, '#tab2');

        await page.click('#open');

        expect(new URL(page.url()).hash).toBe('#tab2:dialog');
        await expect(page.locator('#dialog')).toBeVisible();
        expect(await page.evaluate(() => window.ownClick)).toBe(1);
    });

    test('puts the field of the label that the user clicks in the URL, also with quotes, and the label keeps its own click', async ({ page }) => {
        await open(page, '#tab3');

        await page.click('#name-label');
        expect(new URL(page.url()).hash).toBe('#tab3:name');
        expect(await page.evaluate(() => window.ownLabel)).toBe(true);

        await page.click('label[for="it\'s"]');
        expect(decodeURIComponent(new URL(page.url()).hash)).toBe("#tab3:it's");
    });

    test('started twice, adds nothing twice', async ({ page }) => {
        await open(page);

        await page.evaluate(() => {
            Tabs.init();
            window.links = [];
            const deeplink = Tabs.deeplink;
            Tabs.deeplink = link => {
                window.links.push(link);
                deeplink(link);
            };
        });
        await page.click('#tab2-tab');
        await page.click('#open');

        await expect(page.locator('#tab1_summary-card .card-header a')).toHaveCount(1);
        expect(await page.evaluate(() => window.links)).toEqual(['tab2', 'tab2:dialog']);
    });

    test('says that Bootstrap is missing', async ({ page }) => {
        const errors = [];
        page.on('console', message => message.type() === 'error' && errors.push(message.text()));
        await page.goto('/tests/pages/bare.html');

        await page.evaluate(() => Tabs.init());

        expect(errors).toEqual(['Tabs.init: Bootstrap is not available.']);
    });

    test('init_old warns and starts the tabs', async ({ page }) => {
        const warnings = [];
        page.on('console', message => message.type() === 'warning' && warnings.push(message.text()));
        await page.goto('/tests/pages/all.html#tab2');

        await page.evaluate(html => {
            document.getElementById('fixture').innerHTML = html;
            Tabs.init_old();
        }, TABS);

        expect(await activePane(page)).toBe('tab2');
        expect(warnings).toEqual(['Tabs.init_old() is deprecated. Use Tabs.init() instead.']);
    });
});

test.describe('Tabs.deeplink()', () => {
    test('goes to another tab and element, and leaves only the new one highlighted', async ({ page }) => {
        await open(page, '#tab1:summary');

        await page.evaluate(() => Tabs.deeplink('tab2:details'));

        expect(new URL(page.url()).hash).toBe('#tab2:details');
        expect(await activePane(page)).toBe('tab2');
        await expect(page.locator('.deeplink-highlight')).toHaveCount(1);
        await expect(page.locator('#tab2_details-card')).toHaveClass(/deeplink-highlight/);
    });

    test('without UI, puts the link in the URL with the base of the application', async ({ page }) => {
        await open(page);

        await page.evaluate(() => {
            window.UI = undefined;
            window._base = '/app';
            Tabs.deeplink('tab3');
        });

        expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/app#tab3');
    });
});
