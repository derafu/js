/*! Derafu JS - Main entry point | (c) 2025 Derafu DEV | MIT */

// Note: In a browser environment, the modules should be loaded before this
// file. In Node.js they are loaded from their files.

(function (root) {
    'use strict';

    const node = typeof module === 'object' && module.exports;

    /**
     * A module: the one of the page in a browser, the file in Node.js.
     *
     * @param {string} name - Name of the module in the global object.
     * @param {string} path - File of the module.
     * @returns {Object|undefined} The module, if it is loaded.
     */
    function load(name, path) {
        return root[name] || (node ? require(path) : undefined);
    }

    // Main object where all functions will be assigned.
    const derafu = {
        utils: {},
        ui: {},
        validation: {
            l10n: {
                cl: {},
            },
        },
        form: {},
        tabs: {},
    };

    // Import Utils functions.
    const Utils = load('Utils', './utils.js');
    if (Utils) {
        derafu.utils.generatePassword = Utils.generatePassword;
        derafu.utils.getCookie = Utils.getCookie;
        derafu.utils.getUserLanguage = Utils.getUserLanguage;
        derafu.utils.num = Utils.num;
        derafu.utils.empty = Utils.empty;
        derafu.utils.isInt = Utils.isInt;
        derafu.utils.isFloat = Utils.isFloat;
        derafu.utils.keyValues = Utils.keyValues;
        derafu.utils.selector = Utils.selector;
        derafu.utils.round = Utils.round;
    }

    // Import UI functions.
    const UI = load('UI', './ui.js');
    if (UI) {
        derafu.ui.popup = UI.popup;
        derafu.ui.table = UI.table;
        derafu.ui.notify = UI.notify;
        derafu.ui.copy = UI.copy;
        derafu.ui.paste = UI.paste;
        derafu.ui.share = UI.share;
        derafu.ui.loading = UI.loading;
        derafu.ui.alert = UI.alert;
        derafu.ui.confirm = UI.confirm;
        derafu.ui.scroll = UI.scroll;
        derafu.ui.deeplink = UI.deeplink;
        derafu.ui.print = UI.print;
    }

    // Import Validation functions.
    const ValidationL10nCl = load(
        'ValidationL10nCl',
        './validation/l10n-cl.js',
    );
    if (ValidationL10nCl) {
        derafu.validation.l10n.cl.rut = ValidationL10nCl.rut;
        derafu.validation.l10n.cl.dv = ValidationL10nCl.rut.dv;
    }

    // Import Tabs functions.
    const Tabs = load('Tabs', './tabs.js');
    if (Tabs) {
        derafu.tabs.init = Tabs.init;
        derafu.tabs.init_old = Tabs.init_old; // For backward compatibility.
        derafu.tabs.handleURLDeeplink = Tabs.handleURLDeeplink;
        derafu.tabs.handleTabDeeplink = Tabs.handleTabDeeplink;
        derafu.tabs.addLinksToTabCards = Tabs.addLinksToTabCards;
        derafu.tabs.bindModalButtons = Tabs.bindModalButtons;
        derafu.tabs.bindFormElements = Tabs.bindFormElements;
        derafu.tabs.deeplink = Tabs.deeplink;
    }

    // Import Form functions.
    const Form = load('Form', './form.js');
    if (Form) {
        derafu.form = Form;
    }

    // Export module for use in Node.js, or leave it in the global object of the
    // browser.
    if (node) {
        module.exports = derafu;
    } else {
        root.derafu = derafu;
    }
})(globalThis);
