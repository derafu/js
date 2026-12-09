/*! Form functions | (c) 2025 Derafu DEV | MIT */

// Note: In a browser environment, the form modules should be loaded before
// this file. The modules are: FormValidation, FormFields, FormTables.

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

    // Main object where all form functions will be assigned for backward
    // compatibility.
    const Form = {};

    // Import FormValidation functions.
    const FormValidation = load('FormValidation', './form/validation.js');
    if (FormValidation) {
        Form.loading = FormValidation.loading;
        Form.alert = FormValidation.alert;
        Form.confirm = FormValidation.confirm;
        Form.check = FormValidation.check;
        Form.check_notempty = FormValidation.check_notempty;
        Form.check_real = FormValidation.check_real;
        Form.check_email = FormValidation.check_email;
        Form.check_rut = FormValidation.check_rut;
        Form.getFieldLabel = FormValidation.getFieldLabel;
    }

    // Import FormFields functions.
    const FormFields = load('FormFields', './form/fields.js');
    if (FormFields) {
        Form.post = FormFields.post;
        Form.showPassword = FormFields.showPassword;
        Form.generatePassword = FormFields.generatePassword;
        Form.growup = FormFields.growup;
        Form.fixFields = FormFields.fixFields;
        Form.checkboxesSet = FormFields.checkboxesSet;
        Form.removeOptions = FormFields.removeOptions;
        Form.addOptions = FormFields.addOptions;
    }

    // Import FormTables functions.
    const FormTables = load('FormTables', './form/tables.js');
    if (FormTables) {
        Form.addJS = FormTables.addJS;
        Form.delJS = FormTables.delJS;
        Form.updateTablecheck = FormTables.updateTablecheck;
    }

    // Export module for use in Node.js, or leave it in the global object of the
    // browser.
    if (node) {
        module.exports = Form;
    } else {
        root.Form = Form;
    }
})(globalThis);
