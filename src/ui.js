/*! UI functions | (c) 2025 Derafu DEV | MIT */

(function (root) {
    'use strict';

    // Object where UI functions will be assigned. Loading the file again keeps
    // the same object.
    const UI = root.UI || {};

    /**
     * The texts that the functions show. An application in another language
     * replaces them, for example: `UI.texts.copied = '¡Copiado!'`. The buttons
     * of the dialogs are the ones of bootbox, in the language that the
     * application gives to it (`bootbox.setDefaults({ locale: 'es' })`, with
     * `bootbox.locales.min.js` loaded).
     */
    UI.texts = Object.assign(
        {
            copied: 'Copied!',
            pasted: 'Pasted!',
            loading: 'Loading...',
            alertTitle: 'A problem occurred',
            confirmTitle: 'Confirmation required',
            confirmMessage: 'Are you sure you want to perform this action?',
            shareTitle: 'Send message via %s',
            sharePhone: 'Phone:',
            shareSend: 'Send',
            sharePhonePrefix: '+56 9 ',
        },
        UI.texts,
    );

    /**
     * Opens a new browser window as a popup.
     *
     * @param {string} url - URL to open in the popup.
     * @param {number} w - Width of the popup window.
     * @param {number} h - Height of the popup window.
     * @param {string} [s] - Indicates if scrollbars are shown ("yes" or "no").
     * Default is "no".
     * @returns {boolean} Always returns false.
     */
    UI.popup = function (url, w, h, s) {
        if (s === undefined) {
            s = 'no';
        }
        root.open(
            url,
            '_blank',
            `width=${w},height=${h},directories=no,location=no,menubar=no,` +
                `scrollbars=${s},status=no,toolbar=no,resizable=no`,
        );
        return false;
    };

    /**
     * Creates and returns an HTML <table> element based on the provided data.
     * The titles and the values are text: they are not read as HTML.
     *
     * @param {Object} titles - Object containing the column titles of the
     * table.
     * @param {Array} data - Array of objects where each object represents a
     * table row.
     * @returns {HTMLElement} Constructed <table> element.
     */
    UI.table = function (titles, data) {
        const table = document.createElement('table');
        table.className = 'table table-striped';

        // Create table header.
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        Object.keys(titles).forEach(col => {
            const th = document.createElement('th');
            th.textContent = titles[col];
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Create table body.
        const tbody = document.createElement('tbody');
        data.forEach(rowData => {
            const row = document.createElement('tr');
            Object.keys(titles).forEach(col => {
                const td = document.createElement('td');
                td.textContent = rowData[col];
                row.appendChild(td);
            });
            tbody.appendChild(row);
        });
        table.appendChild(tbody);

        return table;
    };

    /**
     * Shows a notification on screen. Uses Notyf if available (all the
     * notifications share one Notyf, so they are stacked); otherwise uses
     * bootbox, and without bootbox an alert of the browser.
     *
     * The message is HTML: a text that comes from the user must be escaped.
     *
     * @param {string} message - Notification message.
     * @param {number} [duration] - Notification duration in milliseconds.
     * Default is 3000.
     * @param {string} [icon] - Font Awesome icon to prepend to the
     * notification. Default is 'fa-regular fa-bell'.
     * @param {string} [type] - Notyf notification type. Default is 'success'.
     * @returns {void}
     */
    UI.notify = function (message, duration, icon, type) {
        if (duration === undefined) {
            duration = 3000;
        }
        if (icon === undefined) {
            icon = 'fa-regular fa-bell';
        }
        if (type === undefined) {
            type = 'success';
        }

        // Check if Notyf is available.
        if (typeof root.Notyf !== 'undefined') {
            if (!UI._notyf) {
                UI._notyf = new root.Notyf();
            }
            UI._notyf.open({
                type,
                icon: icon ? `<i class="${icon}"></i>` : false,
                message,
                duration,
                position: { x: 'right', y: 'bottom' },
                dismissible: true,
            });
        }

        // Use bootbox if Notyf is not available.
        else if (typeof root.bootbox !== 'undefined') {
            icon = icon ? `<i class="${icon}"></i> ` : '';
            const bb = root.bootbox.dialog({
                message: `<div class="text-center">${icon}${message}</div>`,
                centerVertical: true,
                closeButton: false,
                onEscape: true,
            });
            // The duration counts once the dialog is shown: Bootstrap does not
            // hide a dialog that is still appearing.
            if (duration) {
                bb.one('shown.bs.modal', () => {
                    setTimeout(() => {
                        bb.modal('hide');
                    }, duration);
                });
            }
        }

        // Without libraries, the alert of the browser (as text).
        else {
            const text = document.createElement('div');
            text.innerHTML = message;
            root.alert(text.textContent);
        }
    };
    UI._notyf = null;

    /**
     * Copies a string to the clipboard and shows a confirmation message.
     *
     * @param {string|HTMLElement} source - String or element whose content will
     * be copied to the clipboard.
     * @param {string} [message] - Message to show after copying.
     * Default is UI.texts.copied.
     * @returns {Promise<void>|void} The copy, which ends when the text is in
     * the clipboard.
     */
    UI.copy = function (source, message) {
        // Determine text to copy.
        let textToCopy;
        if (typeof source === 'string') {
            textToCopy = source;
        } else if (source instanceof HTMLElement) {
            if (source.tagName === 'INPUT' || source.tagName === 'TEXTAREA') {
                textToCopy = source.value;
            } else {
                textToCopy = source.innerText;
            }
        } else {
            console.error(
                "UI.copy: The 'source' parameter must be a string or an HTML element.",
            );
            return;
        }

        // Define default message if not provided.
        if (message === undefined) {
            message = UI.texts.copied;
        }

        // The clipboard only exists in a secure context (HTTPS or localhost).
        if (!root.navigator.clipboard) {
            console.error('UI.copy: The clipboard is not available.');
            return;
        }

        // Copy text to clipboard.
        return root.navigator.clipboard
            .writeText(textToCopy)
            .then(() => {
                UI.notify(message, 3000, 'fa-regular fa-copy');
            })
            .catch(err => {
                console.error('Error copying text: ', err);
            });
    };

    /**
     * Pastes text from the clipboard into a form element, returns it as a
     * string, or executes a callback with the pasted text.
     *
     * @param {HTMLElement|function} target - Element where clipboard text will
     * be pasted or callback that receives the text.
     * @param {string} [message] - Message to show after pasting.
     * Default is UI.texts.pasted.
     * @returns {Promise<void>|void} The paste, which ends when the text is
     * where it goes.
     */
    UI.paste = function (target, message) {
        if (typeof target !== 'function' && !(target instanceof HTMLElement)) {
            console.error(
                "UI.paste: The 'target' parameter must be an HTML element or a function.",
            );
            return;
        }

        // Define default message if not provided.
        if (message === undefined) {
            message = UI.texts.pasted;
        }

        // The clipboard only exists in a secure context (HTTPS or localhost).
        if (!root.navigator.clipboard) {
            console.error('UI.paste: The clipboard is not available.');
            return;
        }

        // Paste text from clipboard.
        return root.navigator.clipboard
            .readText()
            .then(text => {
                if (typeof target === 'function') {
                    target(text);
                } else if (
                    target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA'
                ) {
                    target.value = text;
                } else {
                    target.innerText = text;
                }

                UI.notify(message, 3000, 'fa-regular fa-paste');
            })
            .catch(err => {
                console.error('Error pasting text: ', err);
            });
    };

    /**
     * Creates a form to share a message by phone. The phone is asked in a
     * dialog (with `telephone`, or UI.texts.sharePhonePrefix, already written)
     * and the message is opened in a new window.
     *
     * @param {string} telephone - Predefined phone number for the message.
     * @param {string} message - Message to share.
     * @param {string} [method] - Sharing method (default is whatsapp).
     * @returns {void}
     */
    UI.share = function (telephone, message, method) {
        if (method === undefined) {
            method = 'whatsapp';
        }
        root.bootbox.prompt({
            title: UI.texts.shareTitle.replace('%s', method),
            message: `<p>${UI.texts.sharePhone}</p>`,
            centerVertical: true,
            backdrop: true,
            buttons: {
                confirm: {
                    label: UI.texts.shareSend,
                    className: 'btn-success',
                },
                cancel: {
                    className: 'btn-danger',
                },
            },
            value: telephone ? telephone : UI.texts.sharePhonePrefix,
            callback(telephone) {
                if (telephone) {
                    telephone = telephone.replace(/\+| /g, '');
                    if (method === 'whatsapp') {
                        const url = `https://wa.me/${telephone}?text=${encodeURIComponent(message)}`;
                        const win = root.open(url, '_blank');
                        // The browser may block the window.
                        if (win) {
                            win.focus();
                        }
                    }
                }
            },
        });
    };

    /**
     * Creates and displays a loading message in a modal dialog using bootbox.
     * Useful for indicating to the user that an operation is in progress.
     *
     * The message is HTML: a text that comes from the user must be escaped.
     *
     * @param {string} [message] - Message to show to the user.
     * Default is UI.texts.loading.
     * @returns {boolean} Returns true when the loading message was shown.
     */
    UI.loading = function (message) {
        // Assign default message if none was passed.
        if (message === undefined) {
            message = UI.texts.loading;
        }

        // Validate that the message is a string.
        if (typeof message !== 'string') {
            console.error(
                'UI.loading: The provided message is not a valid string.',
            );
            return false;
        }

        root.bootbox.dialog({
            message: `<div class="text-center"><i class="fa fa-spin fa-spinner"></i> ${message}</div>`,
            centerVertical: true,
            closeButton: false,
            onEscape: false,
        });

        return true;
    };

    /**
     * Creates and displays an alert dialog using bootbox.
     * Useful for showing warning or information messages to the user.
     *
     * The message is HTML: a text that comes from the user must be escaped.
     *
     * @param {string} message - Message to show to the user.
     * @param {HTMLElement} [element] - Element to focus after closing the
     * dialog.
     * @returns {void}
     */
    UI.alert = function (message, element) {
        if (typeof message !== 'string') {
            console.error('UI.alert: A string was expected as message.');
            return;
        }

        const box = root.bootbox.alert({
            title: `<i class="fas fa-exclamation-circle fa-fw text-danger"></i> ${UI.texts.alertTitle}`,
            message,
            backdrop: true,
        });

        if (element instanceof HTMLElement) {
            box.on('hidden.bs.modal', function () {
                element.focus();
            });
        }
    };

    /**
     * Creates a confirmation dialog using bootbox, to confirm an action before
     * it is done: sending a form, or following a link. Used as
     * `onsubmit="return UI.confirm(this)"` in a form, or
     * `onclick="return UI.confirm(this)"` in a link or in a submit button.
     *
     * When the user accepts, the form is sent as the browser sends it
     * (`requestSubmit()`): the listeners of its submit event run, and the
     * button that sent it goes with the data. A submit button sends its form
     * with itself. A link is followed.
     *
     * The message is HTML: a text that comes from the user must be escaped.
     *
     * @param {HTMLElement} element - Element (form, submit button or link) that
     * is being confirmed.
     * @param {string} [message] - Message to show to the user.
     * Default is UI.texts.confirmMessage.
     * @param {string} [loading] - Loading message to show during the
     * operation, if provided.
     * @returns {boolean} False while the user has not accepted, so the action
     * does not happen yet; true when the form is being sent after accepting.
     */
    UI.confirm = function (element, message, loading) {
        if (!(element instanceof HTMLElement)) {
            console.error(
                'UI.confirm: The provided element is not a valid HTML element.',
            );
            return false;
        }

        // The form is being sent because the user accepted.
        if (element._uiConfirmed) {
            return true;
        }

        if (message === undefined) {
            message = UI.texts.confirmMessage;
        }
        if (typeof message !== 'string') {
            console.error(
                'UI.confirm: The provided message is not a valid string.',
            );
            return false;
        }

        // The form and the button that sends it.
        let form = null;
        let submitter = null;
        if (element instanceof HTMLFormElement) {
            form = element;
            // The button that the user used, while its submit event runs.
            const event = root.event;
            submitter =
                event && event.type === 'submit' && event.submitter
                    ? event.submitter
                    : null;
        } else if (
            (element instanceof HTMLButtonElement ||
                element instanceof HTMLInputElement) &&
            element.type === 'submit' &&
            element.form
        ) {
            form = element.form;
            submitter = element;
        } else if (!(element instanceof HTMLAnchorElement)) {
            console.error(
                'UI.confirm: The element must be a form, a submit button or a link.',
            );
            return false;
        }

        root.bootbox.confirm({
            title: `<i class="fas fa-question-circle fa-fw text-warning"></i> ${UI.texts.confirmTitle}`,
            message,
            backdrop: true,
            buttons: {
                confirm: {
                    className: 'btn-success',
                },
                cancel: {
                    className: 'btn-danger',
                },
            },
            callback(result) {
                if (!result) {
                    return;
                }
                if (loading && typeof loading === 'string') {
                    UI.loading(loading);
                }
                if (form) {
                    // The submit event runs inside requestSubmit(): while it
                    // runs, the form says that it was confirmed.
                    form._uiConfirmed = true;
                    try {
                        form.requestSubmit(submitter);
                    } finally {
                        delete form._uiConfirmed;
                    }
                } else {
                    root.location = element.href;
                }
            },
        });

        return false;
    };

    /**
     * Smoothly scrolls the page to the specified element.
     *
     * @param {string|HTMLElement} element - Element or ID of the element to
     * scroll to.
     * @param {number} [header_offset] - Offset to adjust the scroll position.
     * Default is 100.
     * @returns {void}
     */
    UI.scroll = function (element, header_offset) {
        if (header_offset === undefined) {
            header_offset = 100;
        }
        if (typeof element === 'string') {
            element = document.getElementById(element);
        }
        if (!(element instanceof HTMLElement)) {
            console.error('UI.scroll: The element to scroll to was not found.');
            return;
        }
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition =
            elementPosition + root.pageYOffset - header_offset;
        setTimeout(() => {
            root.scrollTo({
                top: offsetPosition,
                behavior: 'smooth',
            });
        }, 300);
    };

    /**
     * Updates the browser URL without reloading, adding an anchor link. Uses
     * the `_base` and `_request` variables to construct the URL. If they are
     * not defined, `_base` is defined as the current URL without the hash, and
     * `_request` is left empty.
     *
     * @param {string} link - Anchor to add to the current URL.
     * @returns {void}
     */
    UI.deeplink = function (link) {
        const _base =
            typeof root._base !== 'undefined'
                ? root._base
                : location.href.split('#')[0];
        const _request = root._request || '';
        const url = `${_base}${_request}#${link}`;
        history.replaceState(null, null, url);
    };

    /**
     * Prints a specific element of the page, with the stylesheets of the page.
     *
     * @param {string} element_id - The ID of the element to be printed.
     * @returns {void}
     */
    UI.print = function (element_id) {
        const element = document.getElementById(element_id);
        if (!element) {
            console.error(
                `UI.print: No element found with ID '${element_id}'.`,
            );
            return;
        }

        // Creates a temporary iframe in the document.
        const iframe = document.createElement('iframe');
        iframe.style.position = 'absolute';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);

        // Writes the content to the iframe document, with the stylesheets of
        // the page.
        iframe.contentDocument.write('<html><head><title>Print</title>');
        const links = document.getElementsByTagName('link');
        for (let i = 0; i < links.length; i++) {
            const link = links[i];
            if (link.rel === 'stylesheet') {
                iframe.contentDocument.write(
                    `<link rel="stylesheet" href="${link.href}" type="text/css" />`,
                );
            }
        }
        iframe.contentDocument.write('</head><body>');
        iframe.contentDocument.write(element.innerHTML);
        iframe.contentDocument.write('</body></html>');
        iframe.contentDocument.close();

        // Wait for the iframe to load completely before printing.
        iframe.onload = function () {
            // Call the print method of the iframe.
            iframe.contentWindow.print();

            // Remove the iframe after printing.
            setTimeout(function () {
                document.body.removeChild(iframe);
            }, 1000);
        };
    };

    // Export module for use in Node.js, or leave it in the global object of the
    // browser.
    if (typeof module === 'object' && module.exports) {
        module.exports = UI;
    } else {
        root.UI = UI;
    }
})(globalThis);
