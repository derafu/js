import { createRequire } from 'node:module';
import { expect, test } from '../fixtures.mjs';

const require = createRequire(import.meta.url);

/** The functions that each module gives, and where the aggregators put them. */
const UTILS = ['generatePassword', 'getCookie', 'getUserLanguage', 'num', 'empty', 'isInt', 'isFloat', 'keyValues', 'selector', 'round'];
const UI = ['popup', 'table', 'notify', 'copy', 'paste', 'share', 'loading', 'alert', 'confirm', 'scroll', 'deeplink', 'print'];
const TABS = ['handleURLDeeplink', 'handleTabDeeplink', 'addLinksToTabCards', 'bindModalButtons', 'bindFormElements', 'deeplink'];
const VALIDATION = ['loading', 'alert', 'confirm', 'check', 'check_notempty', 'check_real', 'check_email', 'check_rut', 'getFieldLabel'];
const FIELDS = ['post', 'showPassword', 'generatePassword', 'growup', 'fixFields', 'checkboxesSet', 'removeOptions', 'addOptions'];
const TABLES = ['addJS', 'delJS', 'updateTablecheck'];

/**
 * The names of the functions of an aggregator that are not the ones of their
 * module, in the browser.
 */
function mismatches(page) {
    return page.evaluate(
        ({ UTILS, UI, TABS, VALIDATION, FIELDS, TABLES }) => {
            const wrong = [];
            const same = (name, given, expected) => {
                if (typeof expected !== 'function' || given !== expected) {
                    wrong.push(name);
                }
            };
            UTILS.forEach(name => same(`derafu.utils.${name}`, derafu.utils[name], Utils[name]));
            UTILS.forEach(name => same(`__.${name}`, __[name], Utils[name]));
            UI.forEach(name => same(`derafu.ui.${name}`, derafu.ui[name], window.UI[name]));
            UI.forEach(name => same(`__.${name}`, __[name], window.UI[name]));
            TABS.forEach(name => same(`derafu.tabs.${name}`, derafu.tabs[name], Tabs[name]));
            TABS.forEach(name => same(`__.tabs.${name}`, __.tabs[name], Tabs[name]));
            same('derafu.tabs.init', derafu.tabs.init, Tabs.init);
            same('__.tabs_init', __.tabs_init, Tabs.init_old);
            same('derafu.validation.l10n.cl.rut', derafu.validation.l10n.cl.rut, ValidationL10nCl.rut);
            same('derafu.validation.l10n.cl.dv', derafu.validation.l10n.cl.dv, ValidationL10nCl.rut.dv);
            same('__.rut', __.rut, ValidationL10nCl.rut);
            for (const form of ['Form', '__.Form', 'derafu.form']) {
                const target = form === 'Form' ? window.Form : form === '__.Form' ? __.Form : derafu.form;
                VALIDATION.forEach(name => same(`${form}.${name}`, target[name], FormValidation[name]));
                FIELDS.forEach(name => same(`${form}.${name}`, target[name], FormFields[name]));
                TABLES.forEach(name => same(`${form}.${name}`, target[name], FormTables[name]));
            }

            return wrong;
        },
        { UTILS, UI, TABS, VALIDATION, FIELDS, TABLES },
    );
}

test.describe('derafu, __ and Form', () => {
    test('give every function of the modules, in the browser', async ({ page }) => {
        await page.goto('/tests/pages/all.html');

        expect(await mismatches(page)).toEqual([]);
    });

    test('__.tabs() starts the tabs', async ({ page }) => {
        await page.goto('/tests/pages/all.html');

        expect(await page.evaluate(() => {
            let started = 0;
            const init = Tabs.init;
            Tabs.init = () => started++;
            __.tabs();
            Tabs.init = init;

            return [started, __.tabs !== Tabs.init, typeof Tabs.init.deeplink];
        })).toEqual([1, true, 'undefined']);
    });

    test('give every function of the modules, in Node', () => {
        const derafu = require('../../src/derafu.js');
        const __ = require('../../src/__.js');
        const Form = require('../../src/form.js');
        const Utils = require('../../src/utils.js');
        const FormFields = require('../../src/form/fields.js');
        const ValidationL10nCl = require('../../src/validation/l10n-cl.js');

        for (const name of UTILS) {
            expect([name, derafu.utils[name] === Utils[name], __[name] === Utils[name]]).toEqual([name, true, true]);
        }
        for (const name of FIELDS) {
            expect([name, Form[name] === FormFields[name], __.Form[name] === FormFields[name], derafu.form[name] === FormFields[name]]).toEqual([name, true, true, true]);
        }
        expect(derafu.validation.l10n.cl.dv('76192083')).toBe('9');
        expect(ValidationL10nCl.rut === __.rut).toBe(true);
        expect(derafu.utils.round(1.005, 2)).toBe(1.01);
    });
});
