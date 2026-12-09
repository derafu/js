import { expect, test } from '../fixtures.mjs';

/** The page with every library and derafu-js, and some HTML in it. */
async function open(page, html = '', url = '/tests/pages/all.html') {
    await page.goto(url);
    if (html !== '') {
        await page.evaluate(content => {
            document.getElementById('fixture').innerHTML = content;
        }, html);
    }
}

/** The errors that the page writes in the console. */
function consoleErrors(page) {
    const errors = [];
    page.on('console', message => message.type() === 'error' && errors.push(message.text()));
    page.on('pageerror', error => errors.push(error.message));

    return errors;
}

const PASSWORD = `
    <div class="input-group">
        <input type="password" id="password" value="secret">
        <button type="button" id="show" onclick="FormFields.showPassword(this)"><i class="fa-regular fa-eye fa-fw"></i></button>
        <button type="button" id="generate" onclick="FormFields.generatePassword(this, 20)"><i></i></button>
    </div>
    <button type="button" id="alone" onclick="FormFields.showPassword(this)"><i></i></button>`;

test.describe('FormFields.post()', () => {
    test('sends the data by POST, in the same window', async ({ page }) => {
        await open(page);

        await page.evaluate(() => FormFields.post('/echo', { name: 'Ana', note: 'a & b' }));
        await page.waitForURL('**/echo');

        expect(JSON.parse(await page.locator('#echo').textContent())).toEqual([['name', 'Ana'], ['note', 'a & b']]);
    });

    test('sends the data in a new window when asked, and leaves the page as it was', async ({ page }) => {
        await open(page);

        const [popup] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => FormFields.post('/echo', { id: 7 }, true))]);
        await popup.waitForURL('**/echo');

        expect(JSON.parse(await popup.locator('#echo').textContent())).toEqual([['id', '7']]);
        expect(await page.evaluate(() => document.querySelectorAll('form').length)).toBe(0);
    });

    test('says that the arguments are not valid', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        await page.evaluate(() => {
            FormFields.post('/echo', null);
            FormFields.post(5, {});
        });

        expect(errors).toEqual(['FormFields.post: Invalid arguments.', 'FormFields.post: Invalid arguments.']);
        expect(page.url()).toContain('/tests/pages/all.html');
    });
});

test.describe('FormFields.showPassword() and FormFields.generatePassword()', () => {
    test('shows and hides the password, with its icon', async ({ page }) => {
        await open(page, PASSWORD);

        await page.click('#show');
        expect(await page.evaluate(() => [document.getElementById('password').type, document.querySelector('#show i').className])).toEqual(['text', 'fa-regular fa-eye-slash fa-fw']);
        await page.click('#show');
        expect(await page.evaluate(() => [document.getElementById('password').type, document.querySelector('#show i').className])).toEqual(['password', 'fa-regular fa-eye fa-fw']);
    });

    test('fills the field with a new password, and tells the listeners of the field', async ({ page }) => {
        await open(page, PASSWORD);
        await page.evaluate(() => {
            window.inputs = 0;
            document.getElementById('fixture').addEventListener('input', () => window.inputs++);
        });

        await page.click('#generate');

        const [value, inputs] = await page.evaluate(() => [document.getElementById('password').value, window.inputs]);
        expect(value).toHaveLength(20);
        expect(value).not.toBe('secret');
        expect(inputs).toBe(1);
    });

    test('say that the field is not there, instead of failing', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page, PASSWORD);

        await page.click('#alone');
        await page.evaluate(() => {
            FormFields.generatePassword(document.getElementById('alone'));
            FormFields.showPassword('show');
        });

        expect(errors).toEqual([
            'FormFields.showPassword: Input not found.',
            'FormFields.generatePassword: Input not found.',
            'FormFields.showPassword: The provided argument is not a valid HTML element.',
        ]);
    });

    test('say what is wrong with their arguments, and change nothing', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page, PASSWORD + '<div class="input-group"><input type="password" id="other"><button type="button" id="no-icon" onclick="FormFields.showPassword(this)">Show</button></div>');

        await page.click('#no-icon');
        await page.evaluate(() => FormFields.generatePassword('generate'));

        expect(errors).toEqual(['FormFields.showPassword: Icon not found.', 'FormFields.generatePassword: The provided argument is not a valid HTML element.']);
        expect(await page.evaluate(() => [document.getElementById('other').type, document.getElementById('password').value])).toEqual(['password', 'secret']);
    });

    test('generatePassword says that Utils is missing', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page, PASSWORD);

        await page.evaluate(() => {
            window.Utils = undefined;
        });
        await page.click('#generate');

        expect(errors).toEqual(['FormFields.generatePassword: Utils.generatePassword() is not available. Make sure utils.js is loaded before this file.']);
        expect(await page.inputValue('#password')).toBe('secret');
    });
});

test.describe('FormFields.growup()', () => {
    test('edits the text in a bigger dialog, cut to the length of the field', async ({ page }) => {
        await open(page, '<input id="text" name="notes[]" maxlength="10" value="short">');

        await page.evaluate(() => FormFields.growup(document.getElementById('text')));
        await expect(page.locator('.bootbox .modal-title')).toHaveText('Edit field: notes');
        await expect(page.locator('.bootbox textarea')).toHaveValue('short');
        await page.locator('.bootbox textarea').fill('a text longer than ten');
        await page.locator('.bootbox .bootbox-accept').click();

        expect(await page.inputValue('#text')).toBe('a text lon');
    });

    test('leaves the field as it was when the user cancels', async ({ page }) => {
        await open(page, '<input id="text" name="notes" value="short">');

        await page.evaluate(() => FormFields.growup(document.getElementById('text')));
        await page.locator('.bootbox textarea').fill('changed');
        await page.locator('.bootbox .bootbox-cancel').click();

        expect(await page.inputValue('#text')).toBe('short');
    });

    test('writes the name of the field as text, in the language of the application', async ({ page }) => {
        await open(page, '<input id="text" name="<img src=x onerror=&quot;window.injected=1&quot;>">');

        await page.evaluate(() => {
            FormFields.texts.growupTitle = 'Editar campo: %s';
            FormFields.texts.growupSave = 'Guardar';
            FormFields.growup(document.getElementById('text'));
        });

        await expect(page.locator('.bootbox .modal-title')).toHaveText('Editar campo: <img src=x onerror="window.injected=1">');
        await expect(page.locator('.bootbox .bootbox-accept')).toHaveText('Guardar');
        await expect(page.locator('.bootbox img')).toHaveCount(0);
        expect(await page.evaluate(() => window.injected)).toBeUndefined();
    });
});

test('FormFields.growup() says that the field is not valid, and opens nothing', async ({ page }) => {
    const errors = consoleErrors(page);
    await open(page);

    await page.evaluate(() => FormFields.growup('text'));

    expect(errors).toEqual(['FormFields.growup: The provided argument is not a valid HTML element.']);
    await expect(page.locator('.bootbox')).toHaveCount(0);
});

test.describe('FormFields.checkboxesSet()', () => {
    test('checks and unchecks the boxes of a name, also one with quotes', async ({ page }) => {
        await open(page, `<input type="checkbox" name="items[]"><input type="checkbox" name="items[]"><input type="checkbox" name="other[]"><input type="checkbox" name="it's[]">`);

        const states = await page.evaluate(() => {
            const read = () => [...document.querySelectorAll('input')].map(box => box.checked);
            FormFields.checkboxesSet('items', true);
            const checked = read();
            FormFields.checkboxesSet("it's", true);
            FormFields.checkboxesSet('items', false);

            return [checked, read()];
        });

        expect(states).toEqual([[true, true, false, false], [false, false, false, true]]);
    });
});

test.describe('FormFields.removeOptions() and FormFields.addOptions()', () => {
    const SELECTS = '<select id="region"><option value="">Choose</option><option value="old">Old</option></select>';
    const OPTIONS = { rm: [{ id: '13101', glosa: 'Santiago' }, { id: '13102', glosa: 'Cerrillos <b>' }], v: { id: '05101', glosa: 'Valparaíso' } };

    test('loads the options of the category and keeps the first ones', async ({ page }) => {
        await open(page, SELECTS);

        const options = await page.evaluate(options => {
            FormFields.addOptions('region', options, 'rm');
            const rm = [...document.getElementById('region').options].map(option => [option.value, option.textContent]);
            FormFields.addOptions('region', options, 'v');
            const v = [...document.getElementById('region').options].map(option => option.value);

            return [rm, v, document.getElementById('region').disabled];
        }, OPTIONS);

        expect(options).toEqual([[['', 'Choose'], ['13101', 'Santiago'], ['13102', 'Cerrillos <b>']], ['', '05101'], false]);
    });

    test('disables the select when the category has no options', async ({ page }) => {
        await open(page, SELECTS);

        expect(await page.evaluate(options => {
            FormFields.addOptions('region', options, 'none', 0);

            return [document.getElementById('region').options.length, document.getElementById('region').disabled];
        }, OPTIONS)).toEqual([0, true]);
    });

    test('removes the options from an index, and says what is not a select', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page, SELECTS);

        expect(await page.evaluate(() => {
            FormFields.removeOptions(document.getElementById('region'), 1);
            FormFields.removeOptions(document.body);
            FormFields.addOptions('missing', {}, 'x');

            return [...document.getElementById('region').options].map(option => option.value);
        })).toEqual(['']);
        expect(errors).toEqual(['FormFields.removeOptions: The provided element is not a valid select.', "FormFields.addOptions: No select element found with ID 'missing'."]);
    });
});

test.describe('FormFields.fixFields()', () => {
    test('starts select2 and the datepicker of the fields that ask for them', async ({ page }) => {
        await open(page, `
            <select id="s" data-wrapper-method="select2" data-wrapper-config="{'placeholder': 'Pick'}" style="width: 200px"><option>a</option></select>
            <input id="d" data-datepicker-config="{'format': 'yyyy-mm-dd'}">
            <input id="m" data-datepicker-config="{'format': 'yyyymm', 'minViewMode': 1}" value="202403">`);

        const result = await page.evaluate(() => {
            FormFields.fixFields(document.getElementById('fixture'));

            return [!!$('#s').data('select2'), $('#s').data('select2').options.get('width'), !!$('#d').data('datepicker'), $('#m').datepicker('getDate').getMonth()];
        });

        expect(result).toEqual([true, '200px', true, 2]);
    });

    test('says that a configuration is not valid JSON, and starts the datepicker with the default one', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page, '<select data-wrapper-method="select2" data-wrapper-config="{bad"></select><input id="d" data-datepicker-config="{bad">');

        const format = await page.evaluate(() => {
            FormFields.fixFields(document.getElementById('fixture'));

            $('#d').datepicker('setDate', new Date(2024, 0, 5));

            return document.getElementById('d').value;
        });

        expect(errors).toHaveLength(2);
        expect(errors[0]).toContain('Error parsing data-wrapper-config');
        expect(errors[1]).toContain('Error parsing data-datepicker-config');
        expect(format).toBe('2024-01-05');
    });

    test('without jQuery says nothing in a page without such fields, and reports the fields that need it', async ({ page }) => {
        const errors = consoleErrors(page);
        await page.goto('/tests/pages/bare.html');
        await page.waitForLoadState('load');
        expect(errors).toEqual([]);

        await page.evaluate(() => {
            document.getElementById('fixture').innerHTML = '<input data-datepicker-config="{}">';
            FormFields.fixFields();
        });

        expect(errors).toEqual(['FormFields.fixFields: jQuery is not available for the fields that need it.']);
    });
});

test.describe('FormTables', () => {
    const TABLE = `
        <table id="items"><tbody><tr><td><input name="item[]" value="first"></td><td><a href="#" class="del" onclick="FormTables.delJS(this); return false">x</a></td></tr></tbody></table>
        <table id="checks"><tbody><tr><td>kept</td></tr></tbody></table>`;

    test('addJS adds the row of the page, starts its fields, focuses it and gives it to the callback', async ({ page }) => {
        await open(page, TABLE);

        const result = await page.evaluate(() => {
            window.inputsJS_items = '<tr><td><input name="item[]"><select data-wrapper-method="select2" data-wrapper-config="{}"><option>x</option></select></td><td><a href="#" class="del" onclick="FormTables.delJS(this); return false">x</a></td></tr>';
            let given = null;
            FormTables.addJS('items', document.body, row => (given = row));
            const rows = document.querySelectorAll('#items tbody tr');

            return [rows.length, given === rows[1], document.activeElement === rows[1].querySelector('input'), !!$(rows[1].querySelector('select')).data('select2')];
        });

        expect(result).toEqual([2, true, true, true]);
    });

    test('delJS removes the row of the link', async ({ page }) => {
        await open(page, TABLE);

        await page.click('#items .del');

        await expect(page.locator('#items tbody tr')).toHaveCount(0);
    });

    test('addJS and delJS say what is missing', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page, TABLE);

        await page.evaluate(() => {
            FormTables.addJS('items');
            FormTables.addJS('missing');
            FormTables.delJS(document.body);
            FormTables.delJS('row');
        });

        await expect(page.locator('#items tbody tr')).toHaveCount(1);
        expect(errors).toEqual([
            "FormTables.addJS: The row of the table 'items' (inputsJS_items) is not defined.",
            "FormTables.addJS: Table body with ID 'missing' not found.",
            'FormTables.delJS: The element is not in a row.',
            'FormTables.delJS: The provided element is not a valid HTML element.',
        ]);
    });

    test('updateTablecheck shows the options of the category with their checkboxes', async ({ page }) => {
        await open(page, TABLE);

        const rows = await page.evaluate(() => {
            const options = { a: [{ code: 1, type: 'x', name: 'One <i>' }, { code: 2, type: 'y', name: 'Two' }], b: { code: 3, type: 'z', name: 'Three' } };
            const read = () => [...document.querySelectorAll('#checks tbody tr')].map(row => [...row.cells].map(cell => (cell.querySelector('input') ? `${cell.querySelector('input').name}=${cell.querySelector('input').value}` : cell.textContent)));
            FormTables.updateTablecheck('checks', 'docs', options, 'a', ['code', 'type'], ['name'], 1);
            const a = read();
            FormTables.updateTablecheck('checks', 'docs', options, 'b', ['code'], ['code', 'name']);

            return [a, read()];
        });

        expect(rows).toEqual([
            [['kept'], ['One <i>', 'docs[]=1;x'], ['Two', 'docs[]=2;y']],
            [['3', 'Three', 'docs[]=3']],
        ]);
    });

    test('updateTablecheck says what is missing', async ({ page }) => {
        const messages = [];
        page.on('console', message => messages.push(`${message.type()}: ${message.text()}`));
        await open(page, TABLE);

        await page.evaluate(() => {
            FormTables.updateTablecheck('missing', 'n', {}, 'a', [], []);
            FormTables.updateTablecheck('checks', 'n', {}, 'a', [], []);
        });

        expect(messages).toEqual(["error: FormTables.updateTablecheck: Table body with ID 'missing' not found.", "warning: FormTables.updateTablecheck: No options found for category 'a'."]);
        await expect(page.locator('#checks tbody tr')).toHaveCount(0);
    });
});
