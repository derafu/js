/*! Generic functions | (c) 2025 Derafu DEV | MIT */

// Note: In a browser environment, the modules should be loaded before this
// file. The modules are: Utils, UI, ValidationL10nCl, Tabs, FormValidation,
// FormFields, FormTables.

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

    // Main object where all functions will be assigned for backward
    // compatibility.
    const __ = {};

    // Import Utils functions.
    const Utils = load('Utils', './utils.js');
    if (Utils) {
        __.generatePassword = Utils.generatePassword;
        __.getCookie = Utils.getCookie;
        __.getUserLanguage = Utils.getUserLanguage;
        __.num = Utils.num;
        __.empty = Utils.empty;
        __.isInt = Utils.isInt;
        __.isFloat = Utils.isFloat;
        __.keyValues = Utils.keyValues;
        __.selector = Utils.selector;
        __.round = Utils.round;
    }

    // Import UI functions.
    const UI = load('UI', './ui.js');
    if (UI) {
        __.popup = UI.popup;
        __.table = UI.table;
        __.notify = UI.notify;
        __.copy = UI.copy;
        __.paste = UI.paste;
        __.share = UI.share;
        __.loading = UI.loading;
        __.alert = UI.alert;
        __.confirm = UI.confirm;
        __.scroll = UI.scroll;
        __.deeplink = UI.deeplink;
        __.print = UI.print;
    }

    // Import Validation functions.
    const ValidationL10nCl = load(
        'ValidationL10nCl',
        './validation/l10n-cl.js',
    );
    if (ValidationL10nCl) {
        __.rut = ValidationL10nCl.rut;
    }

    // Import Tabs functions: `__.tabs()` starts the tabs, and has the other
    // functions of Tabs.
    const Tabs = load('Tabs', './tabs.js');
    if (Tabs) {
        __.tabs = function () {
            return Tabs.init();
        };
        __.tabs_init = Tabs.init_old; // For backward compatibility.
        __.tabs.handleURLDeeplink = Tabs.handleURLDeeplink;
        __.tabs.handleTabDeeplink = Tabs.handleTabDeeplink;
        __.tabs.addLinksToTabCards = Tabs.addLinksToTabCards;
        __.tabs.bindModalButtons = Tabs.bindModalButtons;
        __.tabs.bindFormElements = Tabs.bindFormElements;
        __.tabs.deeplink = Tabs.deeplink;
    }

    // Import Form functions (for backward compatibility).
    const FormValidation = load('FormValidation', './form/validation.js');
    const FormFields = load('FormFields', './form/fields.js');
    const FormTables = load('FormTables', './form/tables.js');
    if (FormValidation || FormFields || FormTables) {
        __.Form = {};
    }
    if (FormValidation) {
        __.Form.loading = FormValidation.loading;
        __.Form.alert = FormValidation.alert;
        __.Form.confirm = FormValidation.confirm;
        __.Form.check = FormValidation.check;
        __.Form.check_notempty = FormValidation.check_notempty;
        __.Form.check_real = FormValidation.check_real;
        __.Form.check_email = FormValidation.check_email;
        __.Form.check_rut = FormValidation.check_rut;
        __.Form.getFieldLabel = FormValidation.getFieldLabel;
    }
    if (FormFields) {
        __.Form.post = FormFields.post;
        __.Form.showPassword = FormFields.showPassword;
        __.Form.generatePassword = FormFields.generatePassword;
        __.Form.growup = FormFields.growup;
        __.Form.fixFields = FormFields.fixFields;
        __.Form.checkboxesSet = FormFields.checkboxesSet;
        __.Form.removeOptions = FormFields.removeOptions;
        __.Form.addOptions = FormFields.addOptions;
    }
    if (FormTables) {
        __.Form.addJS = FormTables.addJS;
        __.Form.delJS = FormTables.delJS;
        __.Form.updateTablecheck = FormTables.updateTablecheck;
    }

    // Export module for use in Node.js, or leave it in the global object of the
    // browser.
    if (node) {
        module.exports = __;
    } else {
        root.__ = __;
    }
})(globalThis);
