import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { expect, test } from '../fixtures.mjs';

const require = createRequire(import.meta.url);

/** The page with Utils (and the rest of derafu-js). */
async function open(page) {
    await page.goto('/tests/pages/all.html');
}

test.describe('Utils.generatePassword()', () => {
    const CHARSET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=';

    test('gives 12 characters of the charset by default, and the length asked for', async ({ page }) => {
        await open(page);
        const [byDefault, long] = await page.evaluate(() => [Utils.generatePassword(), Utils.generatePassword(40)]);

        expect(byDefault).toHaveLength(12);
        expect(long).toHaveLength(40);
        for (const character of byDefault + long) {
            expect(CHARSET).toContain(character);
        }
    });

    test('gives a different password each time', async ({ page }) => {
        await open(page);
        const passwords = await page.evaluate(() => Array.from({ length: 20 }, () => Utils.generatePassword(16)));

        expect(new Set(passwords).size).toBe(20);
    });

    test('warns when the password is shorter than 8 characters', async ({ page }) => {
        await open(page);
        const warnings = [];
        page.on('console', message => message.type() === 'warning' && warnings.push(message.text()));

        expect(await page.evaluate(() => Utils.generatePassword(6))).toHaveLength(6);
        expect(warnings.join()).toContain('less than 8 characters');
    });

    test('without crypto, still gives a password of the charset', async ({ page }) => {
        await open(page);
        const password = await page.evaluate(() => {
            Object.defineProperty(window, 'crypto', { value: undefined });

            return Utils.generatePassword(30);
        });

        expect(password).toHaveLength(30);
        for (const character of password) {
            expect(CHARSET).toContain(character);
        }
    });
});

test.describe('Utils.getCookie()', () => {
    test('gives the whole value, also when it has "=" (base64)', async ({ page }) => {
        await open(page);
        const values = await page.evaluate(() => {
            document.cookie = 'token=YWJj==';
            document.cookie = 'token2=other';
            document.cookie = `name=${encodeURIComponent('Ñandú; y más')}`;

            return [Utils.getCookie('token'), Utils.getCookie('token2'), Utils.getCookie('name'), Utils.getCookie('missing'), Utils.getCookie('token=YWJj')];
        });

        expect(values).toEqual(['YWJj==', 'other', 'Ñandú; y más', null, null]);
    });
});

test.describe('Utils.getUserLanguage() in a browser in English', () => {
    test.use({ locale: 'en-US' });

    test('takes the language of the cookie when it is allowed, or the one of the browser, and keeps it', async ({ page }) => {
        await open(page);

        const languages = await page.evaluate(() => {
            const fresh = (cookie, name) => {
                Utils._userLanguage = null;
                document.cookie = `${name ?? 'app_user_language'}=${cookie}`;

                return Utils.getUserLanguage(name);
            };
            const fromCookie = fresh('ES-ES');
            // It is kept: the cookie is not read again.
            document.cookie = 'app_user_language=en-us';
            const kept = Utils.getUserLanguage();

            return [fromCookie, kept, fresh('fr-fr'), fresh(''), fresh('es-cl', 'lang')];
        });

        expect(languages).toEqual(['es-es', 'es-es', 'en-us', 'en-us', 'es-cl']);
    });
});

test.describe('Utils.getUserLanguage() in a browser in French', () => {
    test.use({ locale: 'fr-FR' });

    test('gives the first allowed language when the browser has one that is not allowed', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => Utils.getUserLanguage())).toBe('es-cl');
    });
});

test.describe('Utils.num()', () => {
    test('formats with the separators of the language', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => [
            Utils.num(1234567, 0, 'es-cl'),
            Utils.num(1234567.891, 2, 'en-us'),
            Utils.num(1234567.891, 1, 'es-es'),
            Utils.num(-1234, 0, 'es-cl'),
            Utils.num(1234.5, true, 'es-cl'),
            Utils.num(1234.56, undefined, 'es-cl'),
            Utils.num(1234.5, 1, 'de-DE'),
            Utils.num(undefined),
        ])).toEqual(['1.234.567', '1,234,567.89', '1.234.567,9', '-1.234', '1.234,50', '1.235', '1.234,5', '0']);
    });

    test('uses the language of the user when none is given', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => {
            Utils._userLanguage = 'en-us';

            return Utils.num(1234.5, 1);
        })).toBe('1,234.5');
    });

    test('reads a number that comes as text', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => [Utils.num('123456789', 0, 'es-cl'), Utils.num('123456789.0125', 4, 'es-cl'), Utils.num(' 42 ', 0, 'es-cl'), Utils.num('1e3', 0, 'es-cl'), Utils.num('-.5', 1, 'es-cl'), Utils.num('+7', 0, 'es-cl'), Utils.num('0021', 0, 'es-cl')])).toEqual(['123.456.789', '123.456.789,0125', '42', '1.000', '-0,5', '7', '21']);
    });

    test('does not format a text that is not a number, and says so', async ({ page }) => {
        const errors = [];
        page.on('console', message => message.type() === 'error' && errors.push(message.text()));
        await open(page);

        expect(await page.evaluate(() => [Utils.num('12abc', 0, 'es-cl'), Utils.num('1,5', 1, 'es-cl'), Utils.num('', 0, 'es-cl'), Utils.num('0x10', 0, 'es-cl'), Utils.num('0b101', 0, 'es-cl'), Utils.num('Infinity', 0, 'es-cl'), Utils.num(null, 0, 'es-cl'), Utils.num(5, -1, 'es-cl'), Utils.num(5, 'two', 'es-cl')])).toEqual(['12abc', '1,5', '', '0x10', '0b101', 'Infinity', null, 5, 5]);
        expect(errors).toEqual([
            ...Array(7).fill('num: The provided argument is not a valid number.'),
            ...Array(2).fill('num: The provided number of decimal digits is not valid.'),
        ]);
    });
});

test.describe('Utils.empty()', () => {
    test('says which values are empty', async ({ page }) => {
        await open(page);

        const [empty, notEmpty] = await page.evaluate(() => [
            [null, undefined, '', NaN, [], {}, new Date('invalid')].map(value => Utils.empty(value)),
            [0, false, ' ', 'text', [0], { a: undefined }, new Date('2024-01-01'), 1].map(value => Utils.empty(value)),
        ]);

        expect(empty).toEqual(Array(7).fill(true));
        expect(notEmpty).toEqual(Array(8).fill(false));
    });

    test('says that a field without value is empty', async ({ page }) => {
        await open(page);
        const results = await page.evaluate(() => {
            document.getElementById('fixture').innerHTML = '<input id="a"><input id="b" value="x"><select id="c"><option value="">-</option></select><textarea id="d">t</textarea>';
            const empty = id => Utils.empty(document.getElementById(id));

            return [empty('a'), empty('b'), empty('c'), empty('d')];
        });

        expect(results).toEqual([true, false, true, false]);
    });
});

test.describe('Utils.isInt() and Utils.isFloat()', () => {
    test('tell integers from the rest', async ({ page }) => {
        await open(page);

        const [integers, others] = await page.evaluate(() => [
            [10, -3, 0, '20', '-0', '-15', '0', '007'].map(value => Utils.isInt(value)),
            [10.5, '20.0', '20.5', 'text', '', ' 20', '1e3', '+5', null, undefined, NaN, Infinity, '0x10', true].map(value => Utils.isInt(value)),
        ]);

        expect(integers).toEqual(Array(8).fill(true));
        expect(others).toEqual(Array(14).fill(false));
    });

    test('tell decimal numbers from the rest', async ({ page }) => {
        await open(page);

        const [decimals, others] = await page.evaluate(() => [
            [10.5, -0.25, '10.5', '2.0', '-0.5', '.5', '10.'].map(value => Utils.isFloat(value)),
            [10, '10', 'text', '', ' ', Infinity, -Infinity, NaN, '1e-3', null, '1.2.3', '.'].map(value => Utils.isFloat(value)),
        ]);

        expect(decimals).toEqual(Array(7).fill(true));
        expect(others).toEqual(Array(12).fill(false));
    });
});

test.describe('Utils.keyValues()', () => {
    test('takes the values of the keys, and undefined for the missing ones', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => Utils.keyValues(['a', 'c', 'x'], { a: 1, b: 2, c: 0 }))).toEqual({ a: 1, c: 0, x: undefined });
    });
});

test.describe('Utils.selector()', () => {
    const DATA = {
        rut: 1,
        dv: '9',
        name: 'Esteban',
        zero: 0,
        no: false,
        none: null,
        commune: { name: 'Santa Cruz', region: { name: "O'Higgins" } },
    };

    test('joins texts and values, also nested ones', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(data => [Utils.selector(data, '(rut)"-"(dv)'), Utils.selector(data, '(name)" ("(rut)"-"(dv)")"'), Utils.selector(data, '(commune.name)" ("(commune.region.name)")"')], DATA)).toEqual(['1-9', 'Esteban (1-9)', "Santa Cruz (O'Higgins)"]);
    });

    test('keeps the values 0 and false, and leaves out the missing ones and null', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(data => [Utils.selector(data, '"n: "(zero)'), Utils.selector(data, '(no)'), Utils.selector(data, '(rut)"-"(missing)'), Utils.selector(data, '(commune.missing.name)'), Utils.selector(data, '(none)"x"')], DATA)).toEqual(['n: 0', 'false', '1-', '', 'x']);
    });
});

test.describe('Utils.round()', () => {
    test('rounds the halves up without the errors of the floating point', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => [Utils.round(1.005, 2), Utils.round(1.255, 2), Utils.round(1234.5678, 0), Utils.round(2.5, 0), Utils.round(-1.5, 0)])).toEqual([1.01, 1.26, 1235, 3, -1]);
    });

    test('rounds the numbers that JavaScript writes with an exponent', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => [Utils.round(1e-7, 2), Utils.round(1.23456e-5, 7), Utils.round(1.5e21, 2)])).toEqual([0, 0.0000123, 1.5e21]);
    });
});

test.describe('Utils in Node', () => {
    test('works without a browser: crypto of Node, no cookies, the first language and no fields', () => {
        const Utils = require('../../src/utils.js');

        expect(Utils.generatePassword(20)).toHaveLength(20);
        expect(Utils.getCookie('any')).toBeNull();
        expect(Utils.getUserLanguage()).toBe('es-cl');
        expect([Utils.empty({}), Utils.empty({ a: 1 })]).toEqual([true, false]);
        expect(Utils.num('1234.5', 1, 'es-cl')).toBe('1.234,5');
        expect(Utils.round(1.005, 2)).toBe(1.01);
    });

    test('the language is the first one whatever the language of the system, which Node gives in its navigator', () => {
        const language = execFileSync(process.execPath, ['-e', "process.stdout.write(require('./src/utils.js').getUserLanguage())"], {
            env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
        });

        expect(String(language)).toBe('es-cl');
    });
});
