import { expect, test } from '../fixtures.mjs';

/** The page with every library and derafu-js, and some HTML in it. */
async function open(page, html = '') {
    await page.goto('/tests/pages/all.html');
    if (html !== '') {
        await page.evaluate(content => {
            document.getElementById('fixture').innerHTML = content;
        }, html);
    }
}

/** The fields that a form sent to `/echo`, in order. */
async function echoed(page) {
    await page.waitForURL('**/echo');

    return JSON.parse(await page.locator('#echo').textContent());
}

/** The errors that the page writes in the console. */
function consoleErrors(page) {
    const errors = [];
    page.on('console', message => message.type() === 'error' && errors.push(message.text()));
    page.on('pageerror', error => errors.push(error.message));

    return errors;
}

test.describe('loading the scripts', () => {
    test('a script loaded twice keeps working, with the same objects', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        await page.evaluate(() => {
            UI.texts.copied = 'Copiado';
            window.before = UI;
        });
        await page.addScriptTag({ url: '/src/ui.js' });
        await page.addScriptTag({ url: '/src/utils.js' });

        expect(await page.evaluate(() => [window.UI === window.before, UI.texts.copied, typeof Utils.num])).toEqual([true, 'Copiado', 'function']);
        expect(errors).toEqual([]);
    });
});

test.describe('UI.table()', () => {
    test('builds the table with the titles and the values as text', async ({ page }) => {
        await open(page);

        const table = await page.evaluate(() => {
            const element = UI.table({ name: 'Name <b>', age: 'Age' }, [{ name: '<i>Ana</i>', age: 30 }, { name: 'Luis', age: 0 }]);

            return { html: element.outerHTML, rows: [...element.rows].map(row => [...row.cells].map(cell => cell.textContent)) };
        });

        expect(table.rows).toEqual([['Name <b>', 'Age'], ['<i>Ana</i>', '30'], ['Luis', '0']]);
        expect(table.html).not.toContain('<i>');
        expect(table.html).toContain('class="table table-striped"');
    });
});

test.describe('UI.popup()', () => {
    test('opens the URL in a new window of the size asked for', async ({ page }) => {
        await open(page);

        const [popup] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => UI.popup('/tests/pages/bare.html', 300, 200))]);
        await popup.waitForLoadState();

        expect(popup.url()).toContain('/tests/pages/bare.html');
        expect(await popup.evaluate(() => [window.innerWidth, window.innerHeight])).toEqual([300, 200]);
    });
});

test.describe('UI.notify()', () => {
    test('shows the notifications with Notyf, all in the same place', async ({ page }) => {
        await open(page);

        await page.evaluate(() => {
            UI.notify('first');
            UI.notify('second', 3000, 'fa-solid fa-check', 'error');
            UI.notify('third');
        });

        await expect(page.locator('.notyf')).toHaveCount(1);
        await expect(page.locator('.notyf__toast')).toHaveCount(3);
        await expect(page.locator('.notyf__toast--error .notyf__message')).toHaveText('second');
        await expect(page.locator('.notyf__toast--error i.fa-check')).toHaveCount(1);
    });

    test('without Notyf shows the message in a dialog of bootbox, that closes after the duration', async ({ page }) => {
        await open(page);

        await page.evaluate(() => {
            window.Notyf = undefined;
            UI.notify('Saved', 300);
        });

        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Saved');
        await expect(page.locator('.bootbox')).toHaveCount(0);
    });

    test('without Notyf and bootbox shows the text in an alert of the browser', async ({ page }) => {
        await page.goto('/tests/pages/bare.html');

        const [dialog] = await Promise.all([page.waitForEvent('dialog'), page.evaluate(() => setTimeout(() => UI.notify('<b>Saved</b>')))]);

        expect([dialog.type(), dialog.message()]).toEqual(['alert', 'Saved']);
        await dialog.accept();
    });
});

test.describe('UI.copy()', () => {
    const HTML = '<input id="input" value="from input"><textarea id="area">from\ntextarea</textarea><div id="div">from <b>div</b></div>';

    test('copies a text, or the value or the text of an element, and says so', async ({ page }) => {
        await open(page, HTML);

        for (const [source, expected] of [["'a text'", 'a text'], ["document.getElementById('input')", 'from input'], ["document.getElementById('area')", 'from\ntextarea'], ["document.getElementById('div')", 'from div']]) {
            await page.evaluate(`UI.copy(${source})`);
            expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
        }
        await expect(page.locator('.notyf__toast').first()).toContainText('Copied!');
    });

    test('says what the application asks, in its language', async ({ page }) => {
        await open(page);

        await page.evaluate(async () => {
            UI.texts.copied = '¡Copiado!';
            await UI.copy('x');
            await UI.copy('y', 'Key copied');
        });

        await expect(page.locator('.notyf__message')).toHaveText(['¡Copiado!', 'Key copied']);
    });

    test('says that the source is not valid, and copies nothing', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        await page.evaluate(() => navigator.clipboard.writeText('before'));
        await page.evaluate(() => UI.copy(42));

        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('before');
        expect(errors.join()).toContain("UI.copy: The 'source' parameter must be a string or an HTML element.");
    });

    test('says that there is no clipboard, instead of failing', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        await page.evaluate(() => {
            Object.defineProperty(navigator, 'clipboard', { value: undefined });
            UI.copy('x');
        });

        expect(errors).toEqual(['UI.copy: The clipboard is not available.']);
    });
});

test('UI.copy() says that the browser did not copy', async ({ page }) => {
    const errors = consoleErrors(page);
    await open(page);

    await page.evaluate(async () => {
        navigator.clipboard.writeText = () => Promise.reject(new Error('denied'));
        await UI.copy('x');
    });

    expect(errors.map(error => error.split('\n')[0])).toEqual(['Error copying text:  Error: denied']);
    await expect(page.locator('.notyf__toast')).toHaveCount(0);
});

test.describe('UI.paste()', () => {
    test('pastes the text in a field, in an element or gives it to a function, and says so', async ({ page }) => {
        await open(page, '<input id="input"><textarea id="area"></textarea><div id="div"></div>');

        const results = await page.evaluate(async () => {
            await navigator.clipboard.writeText('pasted <b>text</b>');
            await UI.paste(document.getElementById('input'));
            await UI.paste(document.getElementById('area'));
            await UI.paste(document.getElementById('div'));
            let given = null;
            await UI.paste(text => (given = text), 'Done');

            return [document.getElementById('input').value, document.getElementById('area').value, document.getElementById('div').innerHTML, given];
        });

        expect(results).toEqual(['pasted <b>text</b>', 'pasted <b>text</b>', 'pasted &lt;b&gt;text&lt;/b&gt;', 'pasted <b>text</b>']);
        await expect(page.locator('.notyf__message')).toHaveText(['Pasted!', 'Pasted!', 'Pasted!', 'Done']);
    });

    test('says that the target is not valid', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        await page.evaluate(() => UI.paste('#input'));

        expect(errors).toEqual(["UI.paste: The 'target' parameter must be an HTML element or a function."]);
    });

    test('says that there is no clipboard, or that the browser did not paste', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page, '<input id="input" value="before">');

        await page.evaluate(async () => {
            navigator.clipboard.readText = () => Promise.reject(new Error('denied'));
            await UI.paste(document.getElementById('input'));
            Object.defineProperty(navigator, 'clipboard', { value: undefined });
            UI.paste(document.getElementById('input'));
        });

        expect(errors.map(error => error.split('\n')[0])).toEqual(['Error pasting text:  Error: denied', 'UI.paste: The clipboard is not available.']);
        expect(await page.inputValue('#input')).toBe('before');
    });
});

test.describe('UI.share()', () => {
    test('asks for the phone and opens WhatsApp with the whole message', async ({ page }) => {
        await open(page);

        await page.evaluate(() => {
            window.open = url => {
                window.opened = url;

                return { focus() {} };
            };
            UI.share('', 'Total: $5 & more #1?');
        });
        await expect(page.locator('.bootbox .modal-title')).toHaveText('Send message via whatsapp');
        await expect(page.locator('.bootbox .bootbox-input')).toHaveValue('+56 9 ');
        await page.locator('.bootbox .bootbox-input').fill('+56 9 1234 5678');
        await page.locator('.bootbox .bootbox-accept').click();

        const opened = await page.evaluate(() => window.opened);
        expect(opened).toBe('https://wa.me/56912345678?text=Total%3A%20%245%20%26%20more%20%231%3F');
        expect(new URL(opened).searchParams.get('text')).toBe('Total: $5 & more #1?');
    });

    test('does not fail when the browser blocks the window', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        await page.evaluate(() => {
            window.open = () => null;
            UI.share('+56 9 1111 2222', 'Hi');
        });
        await page.locator('.bootbox .bootbox-accept').click();
        await expect(page.locator('.bootbox')).toHaveCount(0);

        expect(errors).toEqual([]);
    });
});

test.describe('UI.loading() and UI.alert()', () => {
    test('loading shows its message, or the one of the texts', async ({ page }) => {
        await open(page);

        expect(await page.evaluate(() => UI.loading('Processing...'))).toBe(true);
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Processing...');
    });

    test('loading says the default text, and rejects a message that is not a text', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        expect(await page.evaluate(() => UI.loading(5))).toBe(false);
        await page.evaluate(() => UI.loading());
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Loading...');
        expect(errors).toEqual(['UI.loading: The provided message is not a valid string.']);
    });

    test('alert shows the message and, when it closes, focuses the field', async ({ page }) => {
        await open(page, '<input id="field">');

        await page.evaluate(() => UI.alert('The name is missing', document.getElementById('field')));
        await expect(page.locator('.bootbox .modal-title')).toHaveText('A problem occurred');
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('The name is missing');
        await page.locator('.bootbox .bootbox-accept').click();

        await expect(page.locator('#field')).toBeFocused();
    });

    test('alert says that the message is not a text, and shows nothing', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        await page.evaluate(() => UI.alert(42));

        expect(errors).toEqual(['UI.alert: A string was expected as message.']);
        await expect(page.locator('.bootbox')).toHaveCount(0);
    });

    test('the dialogs speak the language that the application gives to bootbox', async ({ page }) => {
        await open(page, '<form id="form" action="/echo" method="post"></form>');
        await page.addScriptTag({ url: '/node_modules/bootbox/dist/bootbox.locales.min.js' });

        await page.evaluate(() => {
            bootbox.setDefaults({ locale: 'es' });
            UI.texts.confirmTitle = 'Confirmación requerida';
            UI.confirm(document.getElementById('form'), '¿Seguro?');
        });

        await expect(page.locator('.bootbox .modal-title')).toHaveText('Confirmación requerida');
        await expect(page.locator('.bootbox .modal-footer button')).toHaveText(['Cancelar', 'Aceptar']);
    });
});

test.describe('UI.confirm()', () => {
    const FORM = `
        <form id="form" action="/echo" method="post" onsubmit="return UI.confirm(this, 'Send it?')">
            <input name="name" value="Ana">
            <button type="submit" name="action" value="save">Save</button>
            <button type="submit" name="action" value="publish" id="publish">Publish</button>
        </form>
        <form id="other" action="/echo" method="post">
            <input name="kept" value="1">
            <button type="submit" name="go" value="yes" id="button" onclick="return UI.confirm(this)">Go</button>
        </form>
        <a id="link" href="/echo-link" onclick="return UI.confirm(this, 'Leave?')">Leave</a>`;

    test('in a form, sends nothing until the user accepts', async ({ page }) => {
        await open(page, FORM);

        await page.click('#publish');
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Send it?');
        await page.locator('.bootbox .bootbox-cancel').click();
        await expect(page.locator('.bootbox')).toHaveCount(0);

        expect(page.url()).toContain('/tests/pages/all.html');
    });

    test('in a form, sends it with the button that the user used, as the browser does', async ({ page }) => {
        await open(page, FORM);

        await page.click('#publish');
        await page.locator('.bootbox .bootbox-accept').click();

        expect(await echoed(page)).toEqual([['name', 'Ana'], ['action', 'publish']]);
    });

    test('the listeners of the submit event see the form that is sent (as the guard of sudo mode)', async ({ page }) => {
        await open(page, FORM);

        await page.evaluate(() => {
            window.seen = [];
            document.addEventListener('submit', event => {
                window.seen.push(event.submitter ? event.submitter.value : null);
                event.preventDefault();
            });
        });
        await page.click('#publish');
        await page.locator('.bootbox .bootbox-accept').click();
        await expect(page.locator('.bootbox')).toHaveCount(0);

        // The first submit, that the dialog stopped, and the one after accepting.
        expect(await page.evaluate(() => window.seen)).toEqual(['publish', 'publish']);
        // The next submit asks again.
        await page.click('#publish');
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Send it?');
    });

    test('in a submit button, sends its form with it when the user accepts', async ({ page }) => {
        await open(page, FORM);

        await page.click('#button');
        await expect(page.locator('.bootbox .bootbox-body')).toHaveText('Are you sure you want to perform this action?');
        await page.locator('.bootbox .bootbox-accept').click();

        expect(await echoed(page)).toEqual([['kept', '1'], ['go', 'yes']]);
    });

    test('in a link, follows it only when the user accepts', async ({ page }) => {
        await open(page, FORM);

        await page.click('#link');
        await page.locator('.bootbox .bootbox-cancel').click();
        expect(page.url()).toContain('/tests/pages/all.html');

        await page.click('#link');
        await page.locator('.bootbox .bootbox-accept').click();
        await page.waitForURL('**/echo-link');
    });

    test('shows the loading message while the form is sent', async ({ page }) => {
        await open(page, '<form id="slow" action="/echo" method="post"><button type="submit" id="send" onclick="return UI.confirm(this, \'Sure?\', \'Sending...\')">Send</button></form>');

        await page.evaluate(() => document.getElementById('slow').addEventListener('submit', event => event.preventDefault()));
        await page.click('#send');
        await page.locator('.bootbox .bootbox-accept').click();

        await expect(page.locator('.bootbox .bootbox-body', { hasText: 'Sending...' })).toBeVisible();
    });

    test('says that an element that it cannot confirm is not valid', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page, '<div id="div"></div>');

        expect(await page.evaluate(() => [UI.confirm(document.getElementById('div')), UI.confirm('form'), UI.confirm(document.body, 5)])).toEqual([false, false, false]);
        await expect(page.locator('.bootbox')).toHaveCount(0);
        expect(errors).toEqual([
            'UI.confirm: The element must be a form, a submit button or a link.',
            'UI.confirm: The provided element is not a valid HTML element.',
            'UI.confirm: The provided message is not a valid string.',
        ]);
    });
});

test.describe('UI.scroll()', () => {
    test('scrolls to the element, leaving the space of the header', async ({ page }) => {
        await open(page, '<div style="height: 3000px"></div><div id="target">Target</div><div style="height: 3000px"></div>');

        await page.evaluate(() => UI.scroll('target', 50));
        await page.waitForFunction(() => Math.abs(document.getElementById('target').getBoundingClientRect().top - 50) < 2);
    });

    test('says that the element does not exist', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        await page.evaluate(() => UI.scroll('missing'));

        expect(errors).toEqual(['UI.scroll: The element to scroll to was not found.']);
    });
});

test.describe('UI.deeplink()', () => {
    test('puts the link in the URL without loading the page or adding to the history', async ({ page }) => {
        await open(page);

        const lengths = await page.evaluate(() => {
            window.loaded = true;
            const before = history.length;
            UI.deeplink('section:field');

            return [before, history.length];
        });

        expect(page.url()).toMatch(/\/tests\/pages\/all\.html#section:field$/);
        expect(await page.evaluate(() => window.loaded)).toBe(true);
        expect(lengths[1]).toBe(lengths[0]);
    });

    test('uses the base and the request of the application', async ({ page }) => {
        await open(page);

        await page.evaluate(() => {
            window._base = '/app';
            window._request = '/users/edit';
            UI.deeplink('tab2');
        });

        expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/app/users/edit#tab2');
    });
});

test.describe('UI.print()', () => {
    test('prints the element alone, with the stylesheets of the page, and removes what it used', async ({ page }) => {
        await open(page, '<div id="invoice"><h1>Invoice 42</h1></div><p>Not printed</p>');

        const printed = await page.evaluate(
            () =>
                new Promise(resolve => {
                    new MutationObserver((_, observer) => {
                        const iframe = document.querySelector('iframe');
                        if (iframe) {
                            observer.disconnect();
                            iframe.contentWindow.print = () => resolve({ body: iframe.contentDocument.body.innerHTML, styles: [...iframe.contentDocument.querySelectorAll('link[rel=stylesheet]')].map(link => new URL(link.href).pathname) });
                        }
                    }).observe(document.body, { childList: true });
                    UI.print('invoice');
                }),
        );

        expect(printed.body).toBe('<h1>Invoice 42</h1>');
        expect(printed.styles).toEqual(['/node_modules/bootstrap/dist/css/bootstrap.min.css', '/node_modules/notyf/notyf.min.css', '/node_modules/select2/dist/css/select2.min.css']);
        await expect(page.locator('iframe')).toHaveCount(0);
    });

    test('says that the element does not exist', async ({ page }) => {
        const errors = consoleErrors(page);
        await open(page);

        await page.evaluate(() => UI.print('missing'));

        expect(errors).toEqual(["UI.print: No element found with ID 'missing'."]);
        await expect(page.locator('iframe')).toHaveCount(0);
    });
});
