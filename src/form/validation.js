/*! Form validation functions | (c) 2025 Derafu DEV | MIT */

(function (root) {
    'use strict';

    // Object where form validation functions will be assigned. Loading the
    // file again keeps the same object.
    const FormValidation = root.FormValidation || {};

    /**
     * The messages of the checks: `%s` is replaced by the label of the field.
     * An application in another language replaces them, for example:
     * `FormValidation.texts.notempty = '¡%s no puede estar vacío!'`.
     */
    FormValidation.texts = Object.assign(
        {
            invalidField: 'The provided field is not valid!',
            checkbox: 'You must check the box: %s!',
            notempty: '%s cannot be blank!',
            integer: '%s must be an integer!',
            real: '%s must be an integer or decimal number!',
            email: '%s is not valid!',
            date: '%s must be in YYYY-MM-DD format!',
            telephone: '%s must be a valid phone number!',
            rut: '%s is not valid!',
        },
        FormValidation.texts,
    );

    /**
     * An email address as the HTML standard defines it for `<input
     * type="email">`, with at least one dot in the domain (`name@example`
     * is not accepted).
     */
    const EMAIL =
        /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

    /**
     * Whether a value is empty, with Utils when it is loaded.
     *
     * @param {*} value - Value to check.
     * @returns {boolean} True if the value is empty.
     */
    function isEmpty(value) {
        return root.Utils
            ? root.Utils.empty(value)
            : value === null || value === undefined || value === '';
    }

    /**
     * A text written in HTML as it is (`<` is shown, not read as a tag).
     *
     * @param {string} text - Text to write in HTML.
     * @returns {string} The text with its special characters escaped.
     */
    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * [DEPRECATED] Creates and displays a loading message in a modal dialog
     * using bootbox. Useful for indicating to the user that an operation is in
     * progress.
     *
     * @deprecated This function is deprecated and will be removed in future
     * versions. Use UI.loading() instead.
     * @param {string} message - Message to show to the user.
     * @returns {*} Returns the result of UI.loading().
     */
    FormValidation.loading = function (message) {
        console.warn(
            'FormValidation.loading() is deprecated. Use UI.loading() instead.',
        );
        return root.UI.loading(message);
    };

    /**
     * [DEPRECATED] Creates and displays an alert dialog using bootbox.
     * Useful for showing warning or information messages to the user.
     *
     * @deprecated This function is deprecated and will be removed in future
     * versions. Use UI.alert() instead.
     * @param {string} message - Message to show to the user.
     * @param {HTMLElement} [element] - Element to focus after closing the
     * dialog.
     * @returns {*} Returns the result of UI.alert().
     */
    FormValidation.alert = function (message, element) {
        console.warn(
            'FormValidation.alert() is deprecated. Use UI.alert() instead.',
        );
        return root.UI.alert(message, element);
    };

    /**
     * [DEPRECATED] Creates a confirmation dialog using bootbox.
     * Useful for requesting user confirmation before performing an action,
     * such as submitting a form.
     *
     * @deprecated This function is deprecated and will be removed in future
     * versions. Use UI.confirm() instead.
     * @param {HTMLElement} element - Element (form, submit button or link)
     * that is being confirmed.
     * @param {string} [message] - Message to show to the user.
     * @param {string} [loading] - Loading message to show during the
     * operation.
     * @returns {*} Returns the result of UI.confirm().
     */
    FormValidation.confirm = function (element, message, loading) {
        console.warn(
            'FormValidation.confirm() is deprecated. Use UI.confirm() instead.',
        );
        return root.UI.confirm(element, message, loading);
    };

    /**
     * Performs form field validation, applying different checks according to
     * the assigned CSS classes: a field with the class `check` is checked with
     * each of its other classes that names a check (`notempty`, `integer`,
     * `real`, `email`, `emails`, `date`, `telephone`, `rut`). An empty field is
     * only checked when it has `notempty`. A disabled field is not checked.
     *
     * The checks stop at the first field that is not valid: it is marked with
     * `is-invalid`, its message is shown (with UI.alert(), or the alert of the
     * browser) and the field is selected. The valid fields are marked with
     * `is-valid`, and the form with `was-validated` when all of them are.
     *
     * @param {string} [formId] - ID of the form to validate. If not provided,
     * the first form of the page is validated.
     * @returns {boolean} Returns true if all fields pass the validations, false
     * otherwise.
     */
    FormValidation.check = function (formId) {
        const form = formId
            ? document.getElementById(formId)
            : document.querySelector('form');
        if (!form) {
            console.error(
                'FormValidation.check: The form to validate was not found.',
            );
            return false;
        }

        for (const field of form.getElementsByClassName('check')) {
            if (field.disabled) {
                continue;
            }

            try {
                field.value = field.value.trim();
            } catch {
                // Silently fail on fields whose value cannot be set (a file).
            }

            const checks = [...field.classList].filter(
                check => check !== 'check',
            );
            if (!checks.includes('notempty') && isEmpty(field.value)) {
                field.classList.remove('is-invalid');
                field.classList.remove('is-valid');
                continue;
            }

            for (const check of checks) {
                const checkFunction = FormValidation.check[check];
                if (typeof checkFunction !== 'function') {
                    continue;
                }

                const status = checkFunction(field);
                if (status === true) {
                    field.classList.remove('is-invalid');
                    field.classList.add('is-valid');
                    continue;
                }

                field.classList.add('is-invalid');
                field.classList.remove('is-valid');
                form.classList.remove('was-validated');

                // The message is HTML: the label is written as text.
                const message = status.replace(
                    '%s',
                    escapeHtml(FormValidation.getFieldLabel(field)),
                );
                if (root.UI) {
                    root.UI.alert(message, field);
                } else {
                    const text = document.createElement('div');
                    text.innerHTML = message;
                    root.alert(text.textContent);
                }

                try {
                    field.select();
                } catch {
                    // Silently fail when the select() method is not
                    // available on the field.
                }

                return false;
            }
        }

        form.classList.add('was-validated');

        return true;
    };

    /**
     * [DEPRECATED] Validates that a field is not empty.
     *
     * @deprecated This function is deprecated and will be removed in future
     * versions. Use FormValidation.check.notempty() instead.
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns the result of
     * FormValidation.check.notempty().
     */
    FormValidation.check_notempty = function (field) {
        console.warn(
            'FormValidation.check_notempty() is deprecated. Use FormValidation.check.notempty() instead.',
        );
        return FormValidation.check.notempty(field);
    };

    /**
     * Whether the argument of a check is a field: otherwise it is reported.
     *
     * @param {*} field - Argument that the check received.
     * @param {string} check - Name of the check.
     * @returns {boolean} True if the argument is an HTML element.
     */
    function isField(field, check) {
        if (field instanceof HTMLElement) {
            return true;
        }
        console.error(
            `FormValidation.check.${check}: The provided argument is not a valid HTML element.`,
        );
        return false;
    }

    /**
     * Validates that a field is not empty: a checkbox must be checked.
     * Uses the Utils.empty() function to determine if the field is empty.
     *
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns an error message if the field is
     * empty, or true if it is not.
     */
    FormValidation.check.notempty = function (field) {
        if (!isField(field, 'notempty')) {
            return FormValidation.texts.invalidField;
        }
        if (field.type === 'checkbox') {
            if (!field.checked) {
                return FormValidation.texts.checkbox;
            }
        } else if (isEmpty(field.value)) {
            return FormValidation.texts.notempty;
        }
        return true;
    };

    /**
     * Validates that a field contains an integer, and leaves it written as
     * one (`'007'` becomes `'7'`).
     * Uses the Utils.isInt() function for validation.
     *
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns an error message if the field does not
     * contain an integer, or true if it does.
     */
    FormValidation.check.integer = function (field) {
        if (!isField(field, 'integer')) {
            return FormValidation.texts.invalidField;
        }
        if (
            root.Utils
                ? !root.Utils.isInt(field.value)
                : !/^-?\d+$/.test(field.value)
        ) {
            return FormValidation.texts.integer;
        }
        field.value = parseInt(field.value, 10);
        return true;
    };

    /**
     * [DEPRECATED] Validates that a field contains a real number (integer or
     * decimal).
     *
     * @deprecated This function is deprecated and will be removed in future
     * versions. Use FormValidation.check.real() instead.
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns the result of
     * FormValidation.check.real().
     */
    FormValidation.check_real = function (field) {
        console.warn(
            'FormValidation.check_real() is deprecated. Use FormValidation.check.real() instead.',
        );
        return FormValidation.check.real(field);
    };

    /**
     * Validates that a field contains a real number (integer or decimal), with
     * a point or a comma as the decimal separator, and leaves it written as a
     * number of JavaScript (`'123,5'` becomes `'123.5'`).
     * Uses the Utils.isInt() and Utils.isFloat() functions for validation.
     *
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns an error message if the field does not
     * contain a real number, or true if it does.
     */
    FormValidation.check.real = function (field) {
        if (!isField(field, 'real')) {
            return FormValidation.texts.invalidField;
        }
        field.value = field.value.replace(',', '.');
        if (
            root.Utils
                ? !root.Utils.isInt(field.value) &&
                  !root.Utils.isFloat(field.value)
                : !/^-?(\d+|\d+\.\d*|\.\d+)$/.test(field.value)
        ) {
            return FormValidation.texts.real;
        }
        field.value = parseFloat(field.value);
        return true;
    };

    /**
     * [DEPRECATED] Validates that a field contains a valid email address.
     *
     * @deprecated This function is deprecated and will be removed in future
     * versions. Use FormValidation.check.email() instead.
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns the result of
     * FormValidation.check.email().
     */
    FormValidation.check_email = function (field) {
        console.warn(
            'FormValidation.check_email() is deprecated. Use FormValidation.check.email() instead.',
        );
        return FormValidation.check.email(field);
    };

    /**
     * Validates that a field contains a valid email address, as the HTML
     * standard defines it, with a dot in the domain.
     *
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns an error message if the field does not
     * contain a valid email address, or true if it does.
     */
    FormValidation.check.email = function (field) {
        if (!isField(field, 'email')) {
            return FormValidation.texts.invalidField;
        }
        if (!EMAIL.test(field.value)) {
            return FormValidation.texts.email;
        }
        return true;
    };

    /**
     * Validates that a field contains one or several valid email addresses,
     * separated by commas, semicolons or lines. The spaces are removed from
     * the field.
     *
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns an error message if the field does not
     * contain valid emails, or true if it does.
     */
    FormValidation.check.emails = function (field) {
        if (!isField(field, 'emails')) {
            return FormValidation.texts.invalidField;
        }
        field.value = field.value.replace(/ /g, '');
        const emails = field.value
            .replace(/\n/g, ';')
            .replace(/,/g, ';')
            .split(';');
        for (const email of emails) {
            if (!EMAIL.test(email)) {
                return FormValidation.texts.email;
            }
        }
        return true;
    };

    /**
     * Validates that a field contains a date in YYYY-MM-DD format that exists
     * in the calendar (`2023-02-31` does not).
     *
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns an error message if the field does not
     * contain a valid date, or true if it does.
     */
    FormValidation.check.date = function (field) {
        if (!isField(field, 'date')) {
            return FormValidation.texts.invalidField;
        }
        const match =
            /^(\d{4})-(0?[1-9]|1[012])-(0?[1-9]|[12][0-9]|3[01])$/.exec(
                field.value,
            );
        if (!match) {
            return FormValidation.texts.date;
        }
        const [year, month, day] = match.slice(1).map(Number);
        const date = new Date(Date.UTC(year, month - 1, day));
        if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
            return FormValidation.texts.date;
        }
        return true;
    };

    /**
     * Validates that a field contains a phone number in specific format.
     * Example of valid format: +56 9 87654321
     * Uses a regular expression for validation.
     *
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns an error message if the field does not
     * contain a valid phone number, or true if it does.
     */
    FormValidation.check.telephone = function (field) {
        const phoneRegex =
            /^(?:\+\d{1,4}\s?)?(?:(\d{1,3})[\s-]?)?(\d{3,4})[\s-]?(\d{4})$/;
        if (!isField(field, 'telephone')) {
            return FormValidation.texts.invalidField;
        }
        if (!phoneRegex.test(field.value)) {
            return FormValidation.texts.telephone;
        }
        return true;
    };

    /**
     * [DEPRECATED] Validates that a field contains a valid Chilean RUT.
     *
     * @deprecated This function is deprecated and will be removed in future
     * versions. Use FormValidation.check.rut() instead.
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns the result of
     * FormValidation.check.rut().
     */
    FormValidation.check_rut = function (field) {
        console.warn(
            'FormValidation.check_rut() is deprecated. Use FormValidation.check.rut() instead.',
        );
        return FormValidation.check.rut(field);
    };

    /**
     * Validates that a field contains a valid Chilean RUT, and leaves it
     * formatted (`76192083-9` becomes `76.192.083-9`).
     * Uses the ValidationL10nCl.rut() function to determine if the RUT is
     * valid or not: without it, no RUT is valid.
     *
     * @param {HTMLElement} field - Field to validate.
     * @returns {string|boolean} Returns an error message if the RUT is not
     * valid, or true if it is.
     */
    FormValidation.check.rut = function (field) {
        if (!isField(field, 'rut')) {
            return FormValidation.texts.invalidField;
        }
        const rut = root.ValidationL10nCl
            ? root.ValidationL10nCl.rut(field.value, true)
            : false;
        if (rut === false) {
            return FormValidation.texts.rut;
        }
        field.value = rut;
        return true;
    };

    /**
     * Gets the label of a form field: its `<label>` (the one that names it,
     * or the first one of the form group where the field is), its placeholder
     * or its name.
     *
     * @param {HTMLElement} field - Form field from which the label is wanted.
     * @returns {string} Text of the label associated with the field, its
     * placeholder, or its name.
     */
    FormValidation.getFieldLabel = function (field) {
        let labelElement =
            field.labels && field.labels.length ? field.labels[0] : null;
        if (!labelElement) {
            const formGroup = field.parentNode && field.parentNode.parentNode;
            labelElement = formGroup ? formGroup.querySelector('label') : null;
        }
        const label = labelElement
            ? labelElement.textContent.replace('* ', '').trim()
            : field.placeholder;
        return label ? label : field.name;
    };

    // Export module for use in Node.js, or leave it in the global object of the
    // browser.
    if (typeof module === 'object' && module.exports) {
        module.exports = FormValidation;
    } else {
        root.FormValidation = FormValidation;
    }
})(globalThis);
