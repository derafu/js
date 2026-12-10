/*! Utility functions | (c) 2025 Derafu DEV | MIT */

(function (root) {
    'use strict';

    // Object where utility functions will be assigned. Loading the file again
    // keeps the same object.
    const Utils = root.Utils || {};

    /**
     * Generates a secure password using alphanumeric characters and special
     * symbols.
     * If crypto.getRandomValues() is available (browsers and Node), it is used to
     * ensure cryptographic randomness. Otherwise, Math.random() is used as a less
     * secure alternative.
     *
     * @param {number} length - Desired password length. Default length is 12
     * characters.
     * @returns {string} Password generated securely.
     */
    Utils.generatePassword = function (length) {
        // Default length of 12 characters, considered secure for most purposes.
        length = length || 12;

        // Warning if the requested length is less than 8 characters.
        if (length < 8) {
            console.warn(
                'Password length is less than 8 characters. A minimum ' +
                    'length of 8 characters is recommended for greater security.',
            );
        }

        const charset =
            'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=';
        let password = '';

        const crypto = root.crypto;
        if (crypto && crypto.getRandomValues) {
            const array = new Uint32Array(length);
            crypto.getRandomValues(array);

            for (let i = 0; i < length; i++) {
                password += charset.charAt(array[i] % charset.length);
            }
        } else {
            // If for some reason there is no crypto, which is unlikely in
            // modern browsers.
            for (let i = 0; i < length; i++) {
                password += charset.charAt(
                    Math.floor(Math.random() * charset.length),
                );
            }
        }

        return password;
    };

    /**
     * Gets the value of a cookie by its name.
     *
     * @param {string} name - Cookie name.
     * @returns {string|null} Cookie value or null if not found.
     */
    Utils.getCookie = function (name) {
        // Check if we're in a browser environment.
        if (typeof document === 'undefined') {
            // Node.js environment - cookies not available.
            return null;
        }

        for (const cookie of document.cookie.split(';')) {
            // The value goes after the first "=": it may have more of them.
            const separator = cookie.indexOf('=');
            if (
                separator !== -1 &&
                name === cookie.slice(0, separator).trim()
            ) {
                return decodeURIComponent(cookie.slice(separator + 1));
            }
        }
        return null;
    };

    /**
     * Gets the user's language, either from a cookie or from the browser, and
     * verifies if it's in a list of allowed languages. If not, returns a
     * default language. The language is kept for the next calls.
     *
     * @param {string} [cookieName] - Cookie name to search for. Default is
     * 'app_user_language'.
     * @returns {string} Language code to use.
     */
    Utils.getUserLanguage = function (cookieName) {
        if (Utils._userLanguage) {
            return Utils._userLanguage;
        }

        // List of allowed languages (the first language will be the default).
        // Format: Accept-Language HTTP header (generally represented in
        // lowercase).
        const allowedLanguages = ['es-cl', 'es-es', 'en-us'];

        // Without a page (Node.js, which has a navigator with the language of
        // the system) the language is the default one.
        if (typeof document === 'undefined') {
            Utils._userLanguage = allowedLanguages[0];
            return allowedLanguages[0];
        }

        // Try to get language from a cookie.
        if (cookieName === undefined) {
            cookieName = 'app_user_language';
        }
        const cookieLanguage = Utils.getCookie(cookieName);
        if (cookieLanguage) {
            const cookieLanguageLower = cookieLanguage.toLowerCase();
            if (allowedLanguages.includes(cookieLanguageLower)) {
                Utils._userLanguage = cookieLanguageLower;
                return cookieLanguageLower;
            }
        }

        // Get browser language.
        const browserLanguage = navigator.language.toLowerCase();
        if (allowedLanguages.includes(browserLanguage)) {
            Utils._userLanguage = browserLanguage;
            return browserLanguage;
        }

        // Return default language if browser language is not in the list.
        Utils._userLanguage = allowedLanguages[0];
        return allowedLanguages[0];
    };
    Utils._userLanguage = null;

    /**
     * Method that formats a number using thousands separator. If
     * 'decimalDigits' is not specified, 0 is assumed. If 'true' is passed, 2
     * decimals are used.
     *
     * A text is read as a decimal number, with a point and an optional
     * exponent (`1234.5`, `-.5`, `1e3`). A text that is not one (`12abc`,
     * `1,5`, `0x10`, `Infinity`), or an invalid number of decimals, is
     * reported in the console and the value is returned as it was given.
     *
     * @param {number|string} n - Number to format.
     * @param {number|boolean} decimalDigits - Number of decimal digits or true
     * to use 2. If not provided, 0 is assumed.
     * @param {string} [language] - Language to use for number formatting.
     * Default is obtained with Utils.getUserLanguage().
     * @returns {string} Number formatted according to locale.
     */
    Utils.num = function (n, decimalDigits, language) {
        if (typeof n === 'undefined') {
            return '0';
        }

        // Only the decimal notation: Number() also reads hexadecimal, binary
        // and Infinity.
        const value =
            typeof n === 'string'
                ? /^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?\s*$/i.test(n)
                    ? Number(n)
                    : NaN
                : n;

        if (typeof value !== 'number' || isNaN(value)) {
            console.error('num: The provided argument is not a valid number.');
            return n;
        }

        if (decimalDigits === undefined) {
            decimalDigits = 0;
        }
        decimalDigits = decimalDigits === true ? 2 : decimalDigits;
        if (
            typeof decimalDigits !== 'number' ||
            isNaN(decimalDigits) ||
            decimalDigits < 0
        ) {
            console.error(
                'num: The provided number of decimal digits is not valid.',
            );
            return n;
        }

        const options = {
            minimumFractionDigits: decimalDigits,
            maximumFractionDigits: decimalDigits,
        };
        if (language === undefined) {
            language = Utils.getUserLanguage();
        }

        // Map language codes to proper locales for number formatting.
        let locale = language;
        if (language === 'es-cl') {
            locale = 'es-CL';
        } else if (language === 'es-es') {
            locale = 'es-ES';
        } else if (language === 'en-us') {
            locale = 'en-US';
        }

        return new Intl.NumberFormat(locale, options).format(value);
    };

    /**
     * Checks if an object, array, or primitive value is empty. Considers as
     * empty any null, undefined, empty string, NaN number, invalid date, empty
     * array, a literal object without properties, or an HTML element of type
     * input, select, or textarea with empty value.
     *
     * @param {Object|Array|Date|String|Number|HTMLElement} obj - Object, array,
     * primitive value, or HTML element to check.
     * @returns {boolean} Returns true if empty, otherwise false.
     */
    Utils.empty = function (obj) {
        if (obj === null || obj === undefined || obj === '') {
            return true;
        }
        if (typeof obj === 'number' && isNaN(obj)) {
            return true;
        }
        if (obj instanceof Date) {
            return isNaN(obj.getTime());
        }
        if (Array.isArray(obj)) {
            return obj.length === 0;
        }
        // The fields only exist in a browser.
        if (
            typeof HTMLElement !== 'undefined' &&
            (obj instanceof HTMLInputElement ||
                obj instanceof HTMLSelectElement ||
                obj instanceof HTMLTextAreaElement)
        ) {
            return obj.value === '';
        }
        if (typeof obj === 'object') {
            return Object.keys(obj).length === 0;
        }
        return false;
    };

    /**
     * Checks if a value is an integer representation: a number without
     * decimals, or a text with only digits and an optional minus sign before
     * them (`'15'`, `'-15'`, `'007'`).
     *
     * @param {string|number} value - Value to check.
     * @returns {boolean} Returns true if the value is an integer, false
     * otherwise.
     */
    Utils.isInt = function (value) {
        if (typeof value === 'number') {
            return Number.isInteger(value);
        }
        return typeof value === 'string' && /^-?\d+$/.test(value);
    };

    /**
     * Checks if a value is a floating-point number representation: a finite
     * number with decimals, or a text with a decimal point and digits
     * (`'10.5'`, `'2.0'`, `'.5'`, `'-0.5'`). Integers are not floating-point
     * numbers.
     *
     * @param {string|number} value - Value to check.
     * @returns {boolean} Returns true if the value is a floating-point number,
     * false otherwise.
     */
    Utils.isFloat = function (value) {
        if (typeof value === 'number') {
            return Number.isFinite(value) && !Number.isInteger(value);
        }
        return typeof value === 'string' && /^-?(\d+\.\d*|\.\d+)$/.test(value);
    };

    /**
     * Generates an object with the values of the specified keys from a source
     * object.
     *
     * @param {Array} keys - List of keys whose values are desired to be
     * extracted from the source object.
     * @param {Object} source - Source object from which values will be
     * extracted.
     * @returns {Object} - Object with the values of the specified keys, where
     * each key is the original key name and the value is the corresponding
     * value in the source object.
     */
    Utils.keyValues = function (keys, source) {
        const values = {};
        keys.forEach(function (key) {
            values[key] = source[key];
        });
        return values;
    };

    /**
     * Gets the value of an object based on a selector that allows
     * concatenating literal texts and object property values.
     *
     * The selector can include:
     *
     * - Literal texts between double quotes "".
     * - Object properties between parentheses (). A property that does not
     *   exist (or is null) adds nothing.
     *
     * @param {Object} obj - The object from which values will be extracted.
     * @param {string} path - The selector that specifies how to access and
     * concatenate object values.
     * @returns {string} - The result of concatenating the values specified by
     * the selector.
     */
    Utils.selector = function (obj, path) {
        const regex = /\(([^)]+)\)|"([^"]*)"/g;
        let match;
        let result = '';
        while ((match = regex.exec(path)) !== null) {
            // It's a selector, get value from object.
            if (match[1]) {
                const value = match[1]
                    .split('.')
                    .reduce(
                        (acc, part) =>
                            acc === null || acc === undefined
                                ? undefined
                                : acc[part],
                        obj,
                    );
                result += value === null || value === undefined ? '' : value;
            }
            // It's a literal text, add as is.
            else if (match[2]) {
                result += match[2];
            }
        }
        // Return obtained result.
        return result.trim();
    };

    /**
     * Rounds a number to a specified number of decimal places with precise
     * decimal arithmetic. This function avoids floating-point precision issues
     * that can occur with standard Math.round(): the decimal point is moved in
     * the text of the number (its exponent), not by multiplying.
     *
     * @param {number} n - The number to round.
     * @param {number} decimals - The number of decimal places to round to.
     * @returns {number} The rounded number.
     */
    Utils.round = function (n, decimals) {
        // Moves the decimal point of a number, also of one written with an
        // exponent (`1e-7`).
        const shift = (value, places) => {
            const [mantissa, exponent] = String(value).split('e');
            return Number(`${mantissa}e${Number(exponent || 0) + places}`);
        };

        return shift(Math.round(shift(n, decimals)), -decimals);
    };

    // Export module for use in Node.js, or leave it in the global object of the
    // browser.
    if (typeof module === 'object' && module.exports) {
        module.exports = Utils;
    } else {
        root.Utils = Utils;
    }
})(globalThis);
