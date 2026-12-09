/*! Tabs functions | (c) 2025 Derafu DEV | MIT */

(function (root) {
    'use strict';

    // Object where tabs functions will be assigned. Loading the file again
    // keeps the same object.
    const Tabs = root.Tabs || {};

    /**
     * [DEPRECATED] Initializes tabs and manages navigation and display based
     * on URL. Opens the first tab by default and the tab specified in the URL,
     * if it exists. Adds magic links and updates the URL when changing tabs.
     *
     * @deprecated This function is deprecated and will be removed in future
     * versions. Use Tabs.init() instead.
     * @returns {*} Returns the result of Tabs.init().
     */
    Tabs.init_old = function () {
        console.warn('Tabs.init_old() is deprecated. Use Tabs.init() instead.');
        return Tabs.init();
    };

    /**
     * Initializes tabs and manages navigation and display based on URL.
     * Opens the first tab by default and the tab specified in the URL, if it
     * exists. Adds magic links and updates the URL when changing tabs. It
     * needs Bootstrap. Calling it again (for example, after Turbo shows a
     * page) does not repeat what was already added.
     *
     * @returns {void}
     */
    Tabs.init = function () {
        if (typeof root.bootstrap === 'undefined') {
            console.error('Tabs.init: Bootstrap is not available.');
            return;
        }

        // Open the first tab by default.
        const firstTabLink = document.querySelector(
            '.nav-tabs [data-bs-toggle="tab"]',
        );
        if (firstTabLink) {
            new root.bootstrap.Tab(firstTabLink).show();
        }

        // Handle opening tabs based on URL.
        Tabs.handleURLDeeplink();

        // Update URL when clicking on each tab.
        const tabLinks = document.querySelectorAll('[data-bs-toggle="tab"]');
        tabLinks.forEach(tabLink => {
            bindOnce(tabLink, function () {
                const tabId =
                    tabLink.getAttribute('aria-controls') ||
                    (
                        tabLink.getAttribute('data-bs-target') ||
                        tabLink.getAttribute('href') ||
                        ''
                    ).replace('#', '');
                Tabs.deeplink(tabId);
            });
        });

        // Inject animation styles for deeplink highlighting.
        Tabs._injectStyles();

        // Add magic links, modal button actions, and form elements within
        // tabs.
        for (const tabPane of document.querySelectorAll('div.tab-pane')) {
            if (tabPane.id) {
                Tabs.addLinksToTabCards(tabPane);
                Tabs.bindModalButtons(tabPane);
                Tabs.bindFormElements(tabPane);
            }
        }
    };

    /**
     * Adds a click listener to an element, once: an element that already has
     * the one of the tabs is left as it is.
     *
     * @param {HTMLElement} element - Element that is clicked.
     * @param {Function} listener - What the click does.
     * @returns {void}
     */
    function bindOnce(element, listener) {
        if (element.dataset.tabsDeeplink) {
            return;
        }
        element.dataset.tabsDeeplink = '1';
        element.addEventListener('click', listener);
    }

    /**
     * Injects the CSS keyframe animation for deeplink highlighting once into
     * the document head. Uses Bootstrap CSS variables so colors adapt to any
     * theme.
     *
     * @returns {void}
     */
    Tabs._injectStyles = function () {
        if (document.getElementById('derafu-tabs-styles')) {
            return;
        }
        const style = document.createElement('style');
        style.id = 'derafu-tabs-styles';
        style.textContent =
            '@keyframes deeplink-pulse {' +
            '0% { box-shadow: 0 0 0 4px rgba(var(--bs-primary-rgb), 0.5); }' +
            '100% { box-shadow: 0 0 0 0 rgba(var(--bs-primary-rgb), 0); }' +
            '}' +
            '.deeplink-highlight {' +
            'animation: deeplink-pulse 2s ease-out forwards;' +
            '}';
        document.head.appendChild(style);
    };

    /**
     * Highlights an element using a pulse animation. For cards the element
     * itself is targeted; for form elements the nearest Bootstrap container is
     * used (.input-group > .form-floating > parentElement) so that
     * prepend/append addons and floating labels are included in the visual
     * feedback. The highlight class is removed automatically when the
     * animation ends.
     *
     * @param {HTMLElement} element - The element to highlight.
     * @param {boolean} isCard - Whether the element is a card.
     * @returns {void}
     */
    Tabs._highlightElement = function (element, isCard) {
        const target = isCard
            ? element
            : element.closest('.input-group') ||
              element.closest('.form-floating') ||
              element.parentElement;
        if (!target) {
            return;
        }
        if (isCard) {
            target.classList.add('border-primary');
        }
        target.classList.add('deeplink-highlight');
        target.addEventListener(
            'animationend',
            function () {
                target.classList.remove('deeplink-highlight', 'border-primary');
            },
            { once: true },
        );
    };

    /**
     * Scrolls to an element, with UI.scroll() when it is loaded.
     *
     * @param {HTMLElement} element - Element to scroll to.
     * @returns {void}
     */
    function scrollTo(element) {
        if (root.UI) {
            root.UI.scroll(element);
        } else {
            element.scrollIntoView({ behavior: 'smooth' });
        }
    }

    /**
     * Handles opening tabs and focusing on specific elements based on URL:
     * `#tabId` opens the tab whose link has the id `tabId-tab`, and
     * `#tabId:elementId` also goes to an element in it.
     *
     * @returns {void}
     */
    Tabs.handleURLDeeplink = function () {
        const hash = document.location.hash;
        if (hash.length > 1) {
            const deeplink = decodeURIComponent(hash.slice(1));
            const [tabId, elementId] = deeplink.split(':');
            const tabElement = document.getElementById(`${tabId}-tab`);
            if (tabElement) {
                new root.bootstrap.Tab(tabElement).show();
                Tabs.handleTabDeeplink(tabElement, elementId);
            }
        }
    };

    /**
     * Focuses on a specific element within a tab: a card of the tab
     * (`<tabId>_<elementId>-card`) is highlighted, a modal is opened, another
     * element (a field) is highlighted. Without an element, the page goes to
     * the tab.
     *
     * @param {HTMLElement} tabElement - Tab element that has been activated.
     * @param {string} elementId - ID of the specific element within the tab
     * to focus on.
     * @returns {void}
     */
    Tabs.handleTabDeeplink = function (tabElement, elementId) {
        // If the elementId is part of a card ID, scroll to the card.
        const tabElement_id = tabElement.id.replace('-tab', '');
        const cardElement = document.getElementById(
            `${tabElement_id}_${elementId}-card`,
        );
        if (cardElement) {
            Tabs._highlightElement(cardElement, true);
            scrollTo(cardElement);
            return;
        }

        // If the elementId exists on its own, handle according to its type.
        const element = elementId ? document.getElementById(elementId) : null;
        if (element) {
            // If it's a modal, open it.
            if (element.classList.contains('modal')) {
                root.bootstrap.Modal.getOrCreateInstance(element).show();
            }
            // If it's a form element, highlight its container and scroll.
            else {
                Tabs._highlightElement(element, false);
                scrollTo(element);
            }
        }
        // If it's not a card or specific ID, scroll to the tab.
        else {
            scrollTo(tabElement);
        }
    };

    /**
     * Adds magic links to cards within each tab pane: a card whose id is
     * `<tabPaneId>_<name>-card` gets, in its header, a link to itself.
     *
     * @param {HTMLElement} tabPane - The tab panel where links will be added.
     * @returns {void}
     */
    Tabs.addLinksToTabCards = function (tabPane) {
        for (const card of tabPane.querySelectorAll('div.card')) {
            const cardId = card.id;
            if (
                cardId &&
                cardId.startsWith(`${tabPane.id}_`) &&
                cardId.endsWith('-card')
            ) {
                const header = card.querySelector('div.card-header');
                if (header && !header.querySelector('a[data-tabs-card]')) {
                    const deeplink = `${tabPane.id}:${cardId.slice(tabPane.id.length + 1, -'-card'.length)}`;
                    const link = document.createElement('a');
                    link.href = `#${deeplink}`;
                    link.className = 'float-end';
                    link.dataset.tabsCard = '1';
                    link.innerHTML =
                        '<i class="fa-solid fa-link fa-fw text-muted"></i>';
                    link.addEventListener('click', event => {
                        event.preventDefault();
                        Tabs.deeplink(deeplink);
                    });
                    header.insertBefore(link, header.firstChild);
                }
            }
        }
    };

    /**
     * Binds modal actions to buttons within each tab pane: opening a modal
     * puts its link in the URL. The other listeners of the button stay.
     *
     * @param {HTMLElement} tabPane - The tab panel where buttons will be
     * bound.
     * @returns {void}
     */
    Tabs.bindModalButtons = function (tabPane) {
        for (const button of tabPane.querySelectorAll(
            'button[data-bs-toggle="modal"]',
        )) {
            bindOnce(button, () => {
                Tabs.deeplink(
                    `${tabPane.id}:${(button.dataset.bsTarget || '').replace('#', '')}`,
                );
            });
        }
    };

    /**
     * Binds click actions to form element labels within each tab pane:
     * clicking the label of a field puts its link in the URL. The other
     * listeners of the label stay.
     *
     * @param {HTMLElement} tabPane - The tab panel where buttons will be
     * bound.
     * @returns {void}
     */
    Tabs.bindFormElements = function (tabPane) {
        for (const formElement of tabPane.querySelectorAll(
            'form input, form select, form textarea',
        )) {
            if (formElement.id) {
                const label = tabPane.querySelector(
                    `label[for="${CSS.escape(formElement.id)}"]`,
                );
                if (label) {
                    bindOnce(label, () => {
                        Tabs.deeplink(`${tabPane.id}:${formElement.id}`);
                    });
                }
            }
        }
    };

    /**
     * Updates the browser URL and handles the display of tabs and elements
     * based on the provided deeplink. This function is responsible for
     * updating the URL without reloading the page, cleaning previously marked
     * elements (if any), and calling the handleURLDeeplink function to handle
     * the specific URL logic.
     *
     * @param {string} deeplink - The deeplink that represents the tab and/or
     * the specific element to focus on. The expected format is 'tabId' or
     * 'tabId:elementId'.
     * @returns {void}
     */
    Tabs.deeplink = function (deeplink) {
        // Assign deeplink to URL.
        if (root.UI) {
            root.UI.deeplink(deeplink);
        } else {
            const _base =
                typeof root._base !== 'undefined'
                    ? root._base
                    : location.href.split('#')[0];
            const _request = root._request || '';
            history.replaceState(null, null, `${_base}${_request}#${deeplink}`);
        }

        // Cancel any in-progress highlight so only one marked element exists
        // at a time.
        for (const element of document.querySelectorAll(
            '.deeplink-highlight',
        )) {
            element.classList.remove('deeplink-highlight', 'border-primary');
        }

        // Handle opening tabs based on URL.
        Tabs.handleURLDeeplink();
    };

    // Export module for use in Node.js, or leave it in the global object of the
    // browser.
    if (typeof module === 'object' && module.exports) {
        module.exports = Tabs;
    } else {
        root.Tabs = Tabs;
    }
})(globalThis);
