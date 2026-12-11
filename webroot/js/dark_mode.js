/**
 * dark_mode.js
 * Light/dark appearance manager for the logged-in app shell.
 *
 * - The active mode is marked on <html data-os-appearance="dark|light">; all dark
 *   styling lives in css/dark_theme.css and keys off that attribute.
 * - The choice is stored in localStorage ('os_appearance'). No stored value means
 *   light, the application's existing appearance.
 * - The first-paint value is applied by a tiny inline script in the layout <head>,
 *   so this file only handles toggling, syncing other tabs and notifying listeners.
 * - Handlers are delegated, so the toggle works regardless of load order.
 *
 * Public API: window.OSAppearance.get() / set('dark'|'light') / toggle()
 * Event: 'os:appearance-changed' on document, detail = { appearance: 'dark'|'light' }
 */
(function (window, document) {
    'use strict';

    var STORAGE_KEY = 'os_appearance';
    var ATTR = 'data-os-appearance';
    var root = document.documentElement;

    function read() {
        try {
            return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
        } catch (e) {
            return 'light';
        }
    }

    function current() {
        return root.getAttribute(ATTR) === 'dark' ? 'dark' : 'light';
    }

    /** Reflect the mode on the toggle button (icon swap, tooltip, a11y state). */
    function syncToggle(mode) {
        var el = document.getElementById('os-appearance-toggle');
        if (!el) {
            return;
        }
        var isDark = mode === 'dark';
        var label = el.getAttribute(isDark ? 'data-label-light' : 'data-label-dark') || '';
        el.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        el.setAttribute('aria-label', label);
        el.setAttribute('title', label);
        el.setAttribute('data-original-title', label);
    }

    function apply(mode, persist) {
        mode = mode === 'dark' ? 'dark' : 'light';
        root.setAttribute(ATTR, mode);
        if (persist) {
            try {
                window.localStorage.setItem(STORAGE_KEY, mode);
            } catch (e) { /* storage unavailable: the change still applies for this page */ }
        }
        syncToggle(mode);
        try {
            document.dispatchEvent(new CustomEvent('os:appearance-changed', { detail: { appearance: mode } }));
        } catch (e) { /* CustomEvent unsupported: ignore */ }
    }

    var api = {
        get: current,
        set: function (mode) { apply(mode, true); },
        toggle: function () { apply(current() === 'dark' ? 'light' : 'dark', true); }
    };
    window.OSAppearance = api;

    // Keep the attribute in line with storage even if the head script did not run.
    apply(read(), false);

    document.addEventListener('click', function (e) {
        var t = e.target;
        if (t && t.closest && t.closest('#os-appearance-toggle')) {
            e.preventDefault();
            api.toggle();
        }
    });

    document.addEventListener('keydown', function (e) {
        if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.id === 'os-appearance-toggle') {
            e.preventDefault();
            api.toggle();
        }
    });

    // Another tab changed the preference: follow it.
    window.addEventListener('storage', function (e) {
        if (e.key === STORAGE_KEY) {
            apply(e.newValue === 'dark' ? 'dark' : 'light', false);
        }
    });

    // The toggle lives in the header, which may render after this script.
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { syncToggle(current()); });
    } else {
        syncToggle(current());
    }
})(window, document);
