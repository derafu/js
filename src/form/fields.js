/*! Form fields functions | (c) 2025 Derafu DEV | MIT */

(function (root) {
    'use strict';

    // Object where form fields functions will be assigned. Loading the file
    // again keeps the same object.
    const FormFields = root.FormFields || {};

    /**
     * The texts of the dialog of FormFields.growup(): `%s` is replaced by the
     * name of the field. An application in another language replaces them,
     * for example: `FormFields.texts.growupSave = 'Guardar cambios'`.
     */
    FormFields.texts = Object.assign(
        {
            growupTitle: 'Edit field: %s',
            growupSave: 'Save changes',
            growupCancel: 'Cancel',
        },
        FormFields.texts,
    );

    /**
     * The field of a password that is next to a button, in the same
     * `.input-group`, or null (and the error in the console).
     *
     * @param {HTMLElement} button - Button next to the field.
     * @param {string} name - Name of the function that looks for the field.
     * @returns {HTMLInputElement|null} The field, or null.
     */
    function passwordField(button, name) {
        const group = button.closest('.input-group');
        const input = group
            ? group.querySelector('input[type="password"], input[type="text"]')
            : null;
        if (!input) {
            console.error(`FormFields.${name}: Input not found.`);
        }
        return input;
    }

    /**
     * Sends a form via POST to a specific URL.
     * Can optionally open the form in a new window.
     *
     * @param {string} url URL where the form should be sent.
     * @param {Object} data Object with the variables to pass to the form.
     * @param {boolean} [newWindow] Indicates if the form should be opened in a
     * new window.
     * @returns {void}
     */
    FormFields.post = function (url, data, newWindow) {
        if (typeof url !== 'string' || typeof data !== 'object' || !data) {
            console.error('FormFields.post: Invalid arguments.');
            return;
        }
        if (newWindow === undefined) {
            newWindow = false;
        }

        const form = document.createElement('form');
        form.method = 'post';
        form.action = url;
        if (newWindow) {
            form.target = '_blank';
        }

        Object.keys(data).forEach(key => {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = key;
            input.value = data[key];
            form.appendChild(input);
        });

        document.body.appendChild(form);
        form.submit();
        document.body.removeChild(form);
    };

    /**
     * Allows toggling the display of a password field between hidden and
     * visible.
     *
     * Changes the input type from 'password' to 'text' and vice versa, and
     * updates the corresponding icon.
     *
     * @param {HTMLElement} button - Button used to activate the function,
     * located next to the password field (in the same `.input-group`).
     * @returns {void}
     */
    FormFields.showPassword = function (button) {
        if (!(button instanceof HTMLElement)) {
            console.error(
                'FormFields.showPassword: The provided argument is not a valid HTML element.',
            );
            return;
        }

        // Try to find the related password field.
        const input = passwordField(button, 'showPassword');
        const icon = button.querySelector('i');

        // Check if the necessary elements are present.
        if (!input) {
            return;
        }
        if (!icon) {
            console.error('FormFields.showPassword: Icon not found.');
            return;
        }

        // Toggle between showing and hiding the password.
        if (input.type === 'password') {
            input.type = 'text';
            icon.className = 'fa-regular fa-eye-slash fa-fw';
        } else {
            input.type = 'password';
            icon.className = 'fa-regular fa-eye fa-fw';
        }
    };

    /**
     * Fills the password field next to the button with a randomly generated
     * password.
     *
     * Relies on Utils.generatePassword() to create the value, so utils.js must
     * be loaded before this file for this function to work.
     *
     * @param {HTMLElement} button - Button used to activate the function,
     * located next to the password field (in the same `.input-group`).
     * @param {number} [length] - Length of the generated password. Default is
     * 12 (see Utils.generatePassword()).
     * @returns {void}
     */
    FormFields.generatePassword = function (button, length) {
        if (!(button instanceof HTMLElement)) {
            console.error(
                'FormFields.generatePassword: The provided argument is not a valid HTML element.',
            );
            return;
        }
        const Utils = root.Utils;
        if (!Utils || typeof Utils.generatePassword !== 'function') {
            console.error(
                'FormFields.generatePassword: Utils.generatePassword() is not available. Make sure utils.js is loaded before this file.',
            );
            return;
        }

        // Try to find the related password field.
        const input = passwordField(button, 'generatePassword');
        if (!input) {
            return;
        }

        // Fill the field and notify listeners (e.g. validation) of the change.
        input.value = Utils.generatePassword(length);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    };

    /**
     * Allows editing the content of a text field in a larger dialog box.
     * Useful for text fields with extensive content that would benefit from
     * an expanded view. The text is cut to the `maxlength` of the field.
     *
     * @param {HTMLElement} field - Text field that is desired to be edited in
     * a larger dialog box.
     * @returns {void}
     */
    FormFields.growup = function (field) {
        if (!(field instanceof HTMLElement)) {
            console.error(
                'FormFields.growup: The provided argument is not a valid HTML element.',
            );
            return;
        }

        // The title is HTML: the name of the field is written as text.
        const name = document.createElement('span');
        name.textContent = field.name.replace('[]', '');

        const maxLength = field.getAttribute('maxlength');
        root.bootbox.prompt({
            title: FormFields.texts.growupTitle.replace('%s', name.outerHTML),
            inputType: 'textarea',
            value: field.value,
            rows: 5,
            backdrop: true,
            centerVertical: true,
            buttons: {
                confirm: {
                    label: FormFields.texts.growupSave,
                    className: 'btn-success',
                },
                cancel: {
                    label: FormFields.texts.growupCancel,
                    className: 'btn-danger',
                },
            },
            callback(result) {
                if (result !== null) {
                    field.value = maxLength
                        ? result.substring(0, maxLength)
                        : result;
                }
            },
        });
    };

    /**
     * Changes the check state of a group of checkboxes with the same name.
     *
     * @param {string} name - Name of the checkbox array to modify (without
     * the `[]`).
     * @param {boolean} checked - Check state to apply to the checkboxes.
     * @returns {void}
     */
    FormFields.checkboxesSet = function (name, checked) {
        const checkboxes = document.querySelectorAll(
            `input[name="${CSS.escape(`${name}[]`)}"]`,
        );
        checkboxes.forEach(function (checkbox) {
            checkbox.checked = checked;
        });
    };

    /**
     * Removes options from a select element.
     *
     * @param {HTMLSelectElement} selectbox - Select element to be cleared.
     * @param {number} [from] - Index from which to start removing options.
     * Default is 0.
     * @returns {void}
     */
    FormFields.removeOptions = function (selectbox, from) {
        if (from === undefined) {
            from = 0;
        }
        if (!(selectbox instanceof HTMLSelectElement)) {
            console.error(
                'FormFields.removeOptions: The provided element is not a valid select.',
            );
            return;
        }
        while (selectbox.options.length > from) {
            selectbox.remove(from);
        }
    };

    /**
     * Adds options to a select element using a list of options. The select
     * is disabled when the category has no options.
     *
     * @param {string} selectID - Identifier of the select element to modify.
     * @param {Object} opcionesListado - Object with options indexed by a
     * higher category: each option has its `id` and its `glosa` (the text).
     * @param {string} seleccionada - Selected category from which options are
     * wanted to be loaded.
     * @param {number} [dejar] - Number of initial options that should be kept
     * when updating. Default is 1.
     * @returns {void}
     */
    FormFields.addOptions = function (
        selectID,
        opcionesListado,
        seleccionada,
        dejar,
    ) {
        const select = document.getElementById(selectID);
        if (!select) {
            console.error(
                `FormFields.addOptions: No select element found with ID '${selectID}'.`,
            );
            return;
        }
        if (dejar === undefined) {
            dejar = 1;
        }

        FormFields.removeOptions(select, dejar);
        select.disabled = opcionesListado[seleccionada] === undefined;
        if (!select.disabled) {
            const opciones = Array.isArray(opcionesListado[seleccionada])
                ? opcionesListado[seleccionada]
                : [opcionesListado[seleccionada]];
            opciones.forEach(function (opcion) {
                const option = document.createElement('option');
                option.value = opcion.id;
                option.textContent = opcion.glosa;
                select.appendChild(option);
            });
        }
    };

    /**
     * Processes form elements that require additional configuration or
     * initialization within a specific element. This method searches for
     * elements that have specific attributes, such as `data-wrapper-method`
     * and `data-wrapper-config`, and applies the required configuration or
     * initialization, such as activating select2 with specific options, or a
     * datepicker in the fields with `data-datepicker-config`. Both need
     * jQuery: without it, the fields that ask for them are reported.
     *
     * @param {Element} element - The DOM element in which to search and
     * process fields. Usually would be a row recently inserted in a table.
     * @returns {void}
     */
    FormFields.fixFields = function (element) {
        // If element is not provided, use the entire document body.
        if (element === undefined) {
            element = document.body;
        }
        const selects = element.querySelectorAll('select[data-wrapper-method]');
        const dates = element.querySelectorAll('input[data-datepicker-config]');
        if (selects.length === 0 && dates.length === 0) {
            return;
        }

        // The wrappers are plugins of jQuery.
        const $ = root.jQuery;
        if (typeof $ !== 'function') {
            console.error(
                'FormFields.fixFields: jQuery is not available for the fields that need it.',
            );
            return;
        }

        // Adjust select fields through their wrapper if it exists.
        selects.forEach(function (select) {
            const method = select.getAttribute('data-wrapper-method');
            let config = select.getAttribute('data-wrapper-config');
            if (method && config) {
                try {
                    if (typeof $(select)[method] === 'function') {
                        config = JSON.parse(config.replace(/'/g, '"'));
                        if (method === 'select2') {
                            const width = Math.round(select.offsetWidth);
                            if (width) {
                                // Fix size prevents overflow in tables.
                                config['width'] = `${width}px`;
                            }
                        }
                        // Initialize (e.g., select2) in the select field.
                        $(select)[method](config);
                    }
                } catch (e) {
                    console.error('Error parsing data-wrapper-config: ', e);
                }
            }
        });

        // Adjust input fields that use datepicker.
        dates.forEach(function (date) {
            // Datepicker configuration.
            const defaultConfig = {
                format: 'yyyy-mm-dd',
                weekStart: 1,
                todayBtn: 'linked',
                language: 'es',
                todayHighlight: true,
                orientation: 'auto',
                autoclose: true,
            };
            let elementConfig;
            try {
                elementConfig = date.getAttribute('data-datepicker-config')
                    ? JSON.parse(
                          date
                              .getAttribute('data-datepicker-config')
                              .replace(/'/g, '"'),
                      )
                    : {};
            } catch (e) {
                elementConfig = {};
                console.error('Error parsing data-datepicker-config: ', e);
            }
            const config = { ...defaultConfig, ...elementConfig };
            // Initialize datepicker according to configuration.
            if (config.format === 'yyyymm' && date.value) {
                const year = date.value.substring(0, 4);
                const month = date.value.substring(4, 6) - 1;
                $(date)
                    .datepicker(config)
                    .datepicker('update', new Date(year, month));
            } else {
                $(date).datepicker(config);
            }
        });
    };

    // Fix form fields automatically when loading the page.
    if (typeof document !== 'undefined') {
        document.addEventListener('DOMContentLoaded', function () {
            FormFields.fixFields();
        });
    }

    // Export module for use in Node.js, or leave it in the global object of the
    // browser.
    if (typeof module === 'object' && module.exports) {
        module.exports = FormFields;
    } else {
        root.FormFields = FormFields;
    }
})(globalThis);
