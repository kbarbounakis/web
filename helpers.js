// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
const moment = require('moment');
const numeral = require('numeral');
const { ClientDataQueryable } = require('@themost/client');

/**
 * HtmlViewHelper provides a set of helper methods which are available in views e.g. html.lang(), html.moment()
 */
class HtmlViewHelper {
    /**
     * @param {HttpContext} context
     */
    constructor(context) {
        /**
         * @name HtmlViewHelper#context
         * @type HttpContext
         */
        Object.defineProperty(this, 'context', {
            get: function() {
                return context;
            }
        });
    }

    /**
     * @param {HttpContext} context
     * @returns {HtmlViewHelper}
     */
    static create(context) {
        return new HtmlViewHelper(context);
    }

    /**
     * Returns an anti-forgery hidden input element
     * @returns {string}
     */
    antiforgery() {
        const $view = this.parent;
        // create token
        const context = $view.context;
        const value = context.getApplication().getEncryptionStrategy().encrypt(JSON.stringify({
            id: Math.floor(Math.random() * 1000000),
            url: context.request.url,
            date: new Date()
        }));
        // try to set cookie
        context.response.setHeader('Set-Cookie', '.CSRF='.concat(value));
        return $view.writer.writeAttribute('type', 'hidden')
            .writeAttribute('id', '_CSRFToken')
            .writeAttribute('name', '_CSRFToken')
            .writeAttribute('value', value)
            .writeFullBeginTag('input')
            .toString();
    }

    element(obj) {
        return this.document.parentWindow.angular.element(obj);
    }

    /**
     * Returns a two-letter string which represents the current culture e.g. en, fr etc
     * @returns {string}
     */
    lang() {
        const c = this.context.culture();
        if (typeof c === 'string') {
            if (c.length >= 2) {
                return c.toLowerCase().substring(0, 2);
            }
        }
        // in all cases return default culture
        return 'en';
    }

    /**
     * Returns an instance of moment.js formatter
     * @param {*} value
     * @returns {moment.Moment}
     */
    moment(value) {
        return moment(value);
    }

    /**
     * Returns an instance of numeral.js formatter
     * @param {*} value
     * @returns {*}
     */
    numeral(value) {
        return numeral(value);
    }

    /**
     * @returns {ClientDataQueryable}
     */
    getRequestLink() {
        return ClientDataQueryable.parse(this.context.request.url);
    }

    /**
     * @param {string} appRelativeUrl
     * @returns {string}
     */
    resolveUrl(appRelativeUrl) {
        return this.context.getApplication().resolveUrl(appRelativeUrl);
    }
}

module.exports = {
    HtmlViewHelper
};
