import { createRequire } from 'node:module';
import { expect, test } from '../fixtures.mjs';

const require = createRequire(import.meta.url);

/** The page with ValidationL10nCl (and the rest of derafu-js). */
async function open(page) {
    await page.goto('/tests/pages/all.html');
}

test.describe('ValidationL10nCl.rut()', () => {
    test('accepts the RUTs whose check digit is right, written in any usual way', async ({ page }) => {
        await open(page);
        const ruts = ['76.192.083-9', '76,192,083-9', '76192083-9', '761920839', '1-9', '2-7', '31-0', '12345684-K', '12345684-k', '12.345.678-5', '66666666-6'];

        expect(await page.evaluate(ruts => ruts.map(rut => ValidationL10nCl.rut(rut)), ruts)).toEqual(Array(ruts.length).fill(true));
    });

    test('rejects a wrong check digit, a RUT that is not a number and the RUT 0', async ({ page }) => {
        await open(page);
        const ruts = ['76.192.083-0', '1-1', '12.345.678-K', '0-0', '00-0', '', '-', 'K', 'abc-9', '1-2-9', '12345678-', ' 1-9', '1-X'];

        expect(await page.evaluate(ruts => ruts.map(rut => ValidationL10nCl.rut(rut)), ruts)).toEqual(Array(ruts.length).fill(false));
    });

    test('accepts the RUT as a number, as its documentation says', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => [ValidationL10nCl.rut(761920839), ValidationL10nCl.rut(761920830)])).toEqual([true, false]);
    });

    test('formats the valid RUT with thousands separators and the check digit in capitals', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => [ValidationL10nCl.rut('761920839', true), ValidationL10nCl.rut('12345684-k', true), ValidationL10nCl.rut('1-9', true), ValidationL10nCl.rut('1-1', true)])).toEqual(['76.192.083-9', '12.345.684-K', '1-9', false]);
    });

    test('formats the RUT also without Utils', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => {
            window.Utils = undefined;

            return [ValidationL10nCl.rut('761920839', true), ValidationL10nCl.rut('1-9', true), ValidationL10nCl.rut('1234-3', true)];
        })).toEqual(['76.192.083-9', '1-9', '1.234-3']);
    });
});

test.describe('ValidationL10nCl.rut.dv()', () => {
    test('calculates the check digit, also 0 and K', async ({ page }) => {
        await open(page);

        // Calculated by hand: each digit from the right times 2, 3, ..., 7, 2,
        // ...; the digit is 11 minus the rest of the sum divided by 11.
        expect(await page.evaluate(() => ['76192083', 12345684, '12345683', '6', '10', '4', '11', '30', '31'].map(rut => ValidationL10nCl.rut.dv(rut)))).toEqual(['9', 'K', '1', 'K', '8', '3', '6', '2', '0']);
    });
});

test.describe('ValidationL10nCl in Node', () => {
    test('validates and formats without Utils', () => {
        const ValidationL10nCl = require('../../src/validation/l10n-cl.js');

        expect([ValidationL10nCl.rut('76192083-9'), ValidationL10nCl.rut('76192083-0'), ValidationL10nCl.rut('761920839', true)]).toEqual([true, false, '76.192.083-9']);
    });
});
