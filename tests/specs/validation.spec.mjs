import { expect, test } from '../fixtures.mjs';

/** The page with every library and derafu-js, and a form in it. */
async function open(page, html, url = '/tests/pages/all.html') {
    await page.goto(url);
    await page.evaluate(content => {
        document.getElementById('fixture').innerHTML = content;
    }, html);
}

/** Runs a check of FormValidation on a field with a value. */
function check(page, name, value, type = 'text') {
    return page.evaluate(
        ([name, value, type]) => {
            const field = document.createElement('input');
            field.type = type;
            if (type === 'checkbox') {
                field.checked = value;
            } else {
                field.value = value;
            }
            const status = FormValidation.check[name](field);

            return [status, field.value];
        },
        [name, value, type],
    );
}

test.describe('the checks of a field', () => {
    test('notempty: a value, or a checked box', async ({ page }) => {
        await open(page, '');

        expect(await check(page, 'notempty', '')).toEqual(['%s cannot be blank!', '']);
        expect(await check(page, 'notempty', 'x')).toEqual([true, 'x']);
        expect((await check(page, 'notempty', false, 'checkbox'))[0]).toBe('You must check the box: %s!');
        expect((await check(page, 'notempty', true, 'checkbox'))[0]).toBe(true);
    });

    test('integer: only digits, with a minus sign, and leaves the number', async ({ page }) => {
        await open(page, '');

        for (const value of ['abc', '1a', 'a1', '123.0', '123,0', '1e3', '']) {
            expect([value, (await check(page, 'integer', value))[0]]).toEqual([value, '%s must be an integer!']);
        }
        expect(await check(page, 'integer', '123')).toEqual([true, '123']);
        expect(await check(page, 'integer', '-15')).toEqual([true, '-15']);
        expect(await check(page, 'integer', '007')).toEqual([true, '7']);
    });

    test('real: integers and decimals with a point or a comma, and leaves the number', async ({ page }) => {
        await open(page, '');

        for (const value of ['abc', '1a', 'a1', '1.2.3', '']) {
            expect([value, (await check(page, 'real', value))[0]]).toEqual([value, '%s must be an integer or decimal number!']);
        }
        expect(await check(page, 'real', '123,5')).toEqual([true, '123.5']);
        expect(await check(page, 'real', '123.0')).toEqual([true, '123']);
        expect(await check(page, 'real', '123')).toEqual([true, '123']);
        expect(await check(page, 'real', '-0.25')).toEqual([true, '-0.25']);
    });

    test('email: the addresses that the HTML standard accepts, with a dot in the domain', async ({ page }) => {
        await open(page, '');

        for (const value of ['user@example.com', 'user+tag@example.com', 'first.last@sub.example.cl', "o'neil@example.org", 'a@b.museum']) {
            expect([value, (await check(page, 'email', value))[0]]).toEqual([value, true]);
        }
        for (const value of ['user@example', 'user@@example.com', 'user example@x.com', '@example.com', 'user@-example.com', 'user@example.com.', '']) {
            expect([value, (await check(page, 'email', value))[0]]).toEqual([value, '%s is not valid!']);
        }
    });

    test('emails: several addresses separated by commas, semicolons or lines', async ({ page }) => {
        await open(page, '');

        expect(await check(page, 'emails', 'a@example.com, b+x@example.com;c@example.com')).toEqual([true, 'a@example.com,b+x@example.com;c@example.com']);
        expect((await check(page, 'emails', 'a@example.com,b@example'))[0]).toBe('%s is not valid!');
        expect((await check(page, 'emails', 'a@example.com,'))[0]).toBe('%s is not valid!');
    });

    test('date: YYYY-MM-DD and a day that exists', async ({ page }) => {
        await open(page, '');

        for (const value of ['2023-12-19', '2024-02-29', '2023-1-5']) {
            expect([value, (await check(page, 'date', value))[0]]).toEqual([value, true]);
        }
        for (const value of ['19/12/2023', '2023-02-31', '2023-02-29', '2023-04-31', '2023-13-01', '2023-12-32', '']) {
            expect([value, (await check(page, 'date', value))[0]]).toEqual([value, '%s must be in YYYY-MM-DD format!']);
        }
    });

    test('telephone: local and international numbers', async ({ page }) => {
        await open(page, '');

        for (const value of ['1234567', '+56987654321', '+56 9 8765 4321', '22 345 6789']) {
            expect([value, (await check(page, 'telephone', value))[0]]).toEqual([value, true]);
        }
        for (const value of ['123456', 'phone', '+56 9 8765 43210']) {
            expect([value, (await check(page, 'telephone', value))[0]]).toEqual([value, '%s must be a valid phone number!']);
        }
    });

    test('rut: a valid RUT, that is left formatted', async ({ page }) => {
        await open(page, '');

        expect(await check(page, 'rut', '761920839')).toEqual([true, '76.192.083-9']);
        expect(await check(page, 'rut', '1-9')).toEqual([true, '1-9']);
        expect(await check(page, 'rut', '1-2')).toEqual(['%s is not valid!', '1-2']);
    });

    test('rut: without the validation of RUT, no RUT is valid', async ({ page }) => {
        await open(page, '');

        expect(await page.evaluate(() => {
            window.ValidationL10nCl = undefined;
            const field = document.createElement('input');
            field.value = '76192083-9';

            return FormValidation.check.rut(field);
        })).toBe('%s is not valid!');
    });

    test('a check of something that is not a field says so', async ({ page }) => {
        const errors = [];
        page.on('console', message => message.type() === 'error' && errors.push(message.text()));
        await open(page, '');

        const results = await page.evaluate(() => ['notempty', 'integer', 'real', 'email', 'emails', 'date', 'telephone', 'rut'].map(name => FormValidation.check[name]('text')));

        expect(results).toEqual(Array(8).fill('The provided field is not valid!'));
        expect(errors).toHaveLength(8);
        expect(errors[0]).toBe('FormValidation.check.notempty: The provided argument is not a valid HTML element.');
    });
});

test.describe('FormValidation.check()', () => {
    const FORM = `
        <form id="form">
            <div class="mb-3"><div><label for="name">* Name</label><input id="name" class="check notempty" value="  Ana  "></div></div>
            <div class="mb-3"><div><label for="age">Age</label><input id="age" class="form-control check integer" value=""></div></div>
            <div class="mb-3"><div><label for="email">E-mail</label><input id="email" class="check notempty email" value="ana@example.com"></div></div>
            <div class="mb-3"><div><label for="rut">RUT</label><input id="rut" class="check rut" value="761920839"></div></div>
            <input id="off" class="check notempty" value="" disabled>
        </form>`;

    test('accepts the form when every field is valid, and leaves the fields clean and marked', async ({ page }) => {
        await open(page, FORM);

        const result = await page.evaluate(() => [
            FormValidation.check('form'),
            ['name', 'age', 'email', 'rut', 'off'].map(id => [document.getElementById(id).value, document.getElementById(id).className]),
            document.getElementById('form').className,
        ]);

        expect(result).toEqual([
            true,
            [
                ['Ana', 'check notempty is-valid'],
                ['', 'form-control check integer'],
                ['ana@example.com', 'check notempty email is-valid'],
                ['76.192.083-9', 'check rut is-valid'],
                ['', 'check notempty'],
            ],
            'was-validated',
        ]);
        await expect(page.locator('.bootbox')).toHaveCount(0);
    });

    test('stops at the first field that is not valid, says why with its label and selects it', async ({ page }) => {
        await open(page, FORM);

        const result = await page.evaluate(() => {
            document.getElementById('age').value = '12.5';
            document.getElementById('email').value = 'bad';
            document.getElementById('form').classList.add('was-validated');

            return [FormValidation.check('form'), document.getElementById('age').className, document.getElementById('email').className, document.getElementById('form').className];
        });

        expect(result).toEqual([false, 'form-control check integer is-invalid', 'check notempty email', '']);
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Age must be an integer!');
        await page.locator('.bootbox .bootbox-accept').click();
        await expect(page.locator('#age')).toBeFocused();
    });

    test('writes the label as text in the message, not as HTML', async ({ page }) => {
        await open(page, '<form id="form"><label for="x">&lt;img src=x onerror="window.injected=1"&gt;</label><input id="x" class="check notempty"></form>');

        await page.evaluate(() => FormValidation.check('form'));

        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('<img src=x onerror="window.injected=1"> cannot be blank!');
        await expect(page.locator('.bootbox img')).toHaveCount(0);
        expect(await page.evaluate(() => window.injected)).toBeUndefined();
    });

    test('says what the application asks, in its language', async ({ page }) => {
        await open(page, '<form id="form"><label for="x">Nombre</label><input id="x" class="check notempty"></form>');

        await page.evaluate(() => {
            FormValidation.texts.notempty = '¡%s no puede estar vacío!';
            FormValidation.check('form');
        });

        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('¡Nombre no puede estar vacío!');
    });

    test('names the field by its placeholder or its name when it has no label', async ({ page }) => {
        await open(page, '<form id="form"><p><span><input id="a" name="code" placeholder="Code of the product" class="check integer" value="x"></span></p></form>');

        await page.evaluate(() => FormValidation.check('form'));
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Code of the product must be an integer!');

        expect(await page.evaluate(() => {
            const field = document.getElementById('a');
            field.placeholder = '';

            return FormValidation.getFieldLabel(field);
        })).toBe('code');
    });

    test('validates the first form of the page when it is not named', async ({ page }) => {
        await open(page, '<form><input class="check notempty" placeholder="Title"></form>');

        expect(await page.evaluate(() => FormValidation.check())).toBe(false);
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Title cannot be blank!');
    });

    test('says that the form does not exist', async ({ page }) => {
        const errors = [];
        page.on('console', message => message.type() === 'error' && errors.push(message.text()));
        await open(page, '');

        expect(await page.evaluate(() => FormValidation.check('missing'))).toBe(false);
        expect(errors).toEqual(['FormValidation.check: The form to validate was not found.']);
    });

    test('without UI, says why in an alert of the browser, as text', async ({ page }) => {
        await open(page, '<form id="form"><label for="x">Name &amp; surname</label><input id="x" class="check notempty"></form>', '/tests/pages/bare.html');
        await page.evaluate(() => {
            window.UI = undefined;
        });

        const [dialog] = await Promise.all([page.waitForEvent('dialog'), page.evaluate(() => setTimeout(() => FormValidation.check('form')))]);

        expect(dialog.message()).toBe('Name & surname cannot be blank!');
        await dialog.accept();
    });
});

test.describe('the deprecated functions', () => {
    test('warn and do what the new ones do', async ({ page }) => {
        const warnings = [];
        page.on('console', message => message.type() === 'warning' && warnings.push(message.text()));
        await open(page, '<form id="form" action="/echo" method="post"></form>');

        const results = await page.evaluate(() => {
            const field = document.createElement('input');
            field.value = '1,5';

            return [FormValidation.check_real(field), field.value, FormValidation.check_notempty(field), FormValidation.check_email(field), FormValidation.check_rut(field)];
        });
        await page.evaluate(() => FormValidation.alert('Careful'));
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Careful');

        expect(results).toEqual([true, '1.5', true, '%s is not valid!', '%s is not valid!']);
        expect(warnings).toEqual([
            'FormValidation.check_real() is deprecated. Use FormValidation.check.real() instead.',
            'FormValidation.check_notempty() is deprecated. Use FormValidation.check.notempty() instead.',
            'FormValidation.check_email() is deprecated. Use FormValidation.check.email() instead.',
            'FormValidation.check_rut() is deprecated. Use FormValidation.check.rut() instead.',
            'FormValidation.alert() is deprecated. Use UI.alert() instead.',
        ]);
    });

    test('loading and confirm warn and show their dialogs', async ({ page }) => {
        const warnings = [];
        page.on('console', message => message.type() === 'warning' && warnings.push(message.text()));
        await open(page, '<form id="form" action="/echo" method="post"></form>');

        await page.evaluate(() => FormValidation.confirm(document.getElementById('form'), 'Sure?'));
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Sure?');
        await page.locator('.bootbox .bootbox-cancel').click();
        await expect(page.locator('.bootbox')).toHaveCount(0);
        await page.evaluate(() => FormValidation.loading('Wait'));
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Wait');

        expect(warnings).toEqual(['FormValidation.confirm() is deprecated. Use UI.confirm() instead.', 'FormValidation.loading() is deprecated. Use UI.loading() instead.']);
    });
});
