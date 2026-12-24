// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2025, THEMOST LP All rights reserved
import { AbstractMethodError, AbstractClassError, Args, TraceUtils } from '@themost/common';
import path from 'path';
import { HttpApplicationService } from './types';
import _ from 'lodash';
import Symbol from 'symbol';
import sprintfModule from 'sprintf';
import i18n from 'i18n';

// sprintf is a commonjs module without statically analyzable exports
const { sprintf } = sprintfModule;

const culturesProperty = Symbol('cultures');
const defaultCultureProperty = Symbol('defaultCulture');
const librariesProperty = Symbol('libraries');
const defaultLibProperty = 'global';

/**
 * @abstract
 * @class
 * @augments HttpApplicationService
 */
class LocalizationStrategy extends HttpApplicationService {
    /**
     * @param {HttpApplication} app
     */
    constructor(app) {
        super(app);
        if (this.constructor === LocalizationStrategy.prototype.constructor) {
            throw new AbstractClassError();
        }
    }

    /**
     * Gets a collection of available cultures
     * @abstract
     * @public
     * @returns {Array.<string>}
     */
    getCultures() {
        throw new AbstractMethodError();
    }

    /**
     * Gets the default culture of an HTTP application
     * @abstract
     * @public
     * @returns {string}
     */
    getDefaultCulture() {
        throw new AbstractMethodError();
    }

    /**
     * Returns true if the given culture exists in available cultures
     * @param {string} culture
     * @returns {boolean}
     */
    hasCulture(culture) {
        Args.notString(culture, 'Culture');
        return typeof _.find(this.getCultures(), (x) => x === culture) === 'string';
    }

    /**
     * Returns the localized string of the given string
     * @param {string} locale - The target locale
     * @param {...string} str - The string or key which is going to be localized
     * @abstract
     * @returns {*}
     */
    // eslint-disable-next-line no-unused-vars
    getLocaleString(locale, str) {
        throw new AbstractMethodError();
    }

    /**
     * Sets localization data for the specified locale
     * @param {string} locale - A string which represents the target locale
     * @param {Object} data - An object which represents a collection of value-key pairs that are going to be used as localization data
     * @param {boolean=} shouldMerge - A boolean value which indicates whether the specified localization data will be appended to existing localization data or not.
     * @abstract
     */
    // eslint-disable-next-line no-unused-vars
    setLocaleString(locale, data, shouldMerge) {
        throw new AbstractMethodError();
    }
}

/**
 * @class
 * @augments LocalizationStrategy
 */
class DefaultLocalizationStrategy extends LocalizationStrategy {
    /**
     * @param {HttpApplication} app
     */
    constructor(app) {
        super(app);
        const configuration = this.getApplication().getConfiguration();
        this[culturesProperty] = ['en-us'];
        this[defaultCultureProperty] = 'en-us';
        this[librariesProperty] = {};
        if (configuration.settings && Object.prototype.hasOwnProperty.call(configuration.settings, 'localization')) {
            /**
             * @type {{cultures:Array,default:string}}
             */
            const localization = configuration.settings['localization'];
            if (localization != null) {
                if (_.isArray(localization.cultures)) {
                    this[culturesProperty] = localization.cultures;
                }
                if (_.isString(localization.default)) {
                    this[defaultCultureProperty] = localization.default;
                }
            }
        }
    }

    /**
     * Gets a collection of available cultures
     * @public
     * @returns {Array.<string>}
     */
    getCultures() {
        return this[culturesProperty];
    }

    /**
     * Gets the default culture of an HTTP application
     * @public
     * @returns {string}
     */
    getDefaultCulture() {
        return this[defaultCultureProperty];
    }

    /**
     * Resolves localization file path based on the given locale
     * @param {string} locale
     * @returns {string}
     */
    resolveLocalePath(locale) {
        return path.resolve(this.getApplication().getExecutionPath(), _.template('locales/global.${locale}.json')({ locale: locale }));
    }

    /**
     * Returns the localized string of the given string
     * @param {string} locale - The target locale
     * @param {...*} str - The string or key which is going to be localized
     * @returns {*}
     */
    // eslint-disable-next-line no-unused-vars
    getLocaleString(locale, str) {
        const lib = defaultLibProperty;
        const libraries = this[librariesProperty];
        let locLibrary;
        let locText;
        let args;
        if (Object.prototype.hasOwnProperty.call(libraries, lib)) {
            locLibrary = libraries[lib];
            if (Object.prototype.hasOwnProperty.call(locLibrary, locale)) {
                // get localized text
                locText = locLibrary[locale][str] || str;
                // get arguments for final text
                args = Array.prototype.slice.call(arguments, 1);
                // replace the first arguments with the localized text
                args[0] = locText;
                // format text
                return sprintf.apply(sprintf, args);
            }
        }
        let libraryFile;
        try {
            libraryFile = this.resolveLocalePath(locale);
        }
        catch (err) {
            if (err.code === 'ENOENT' || err.code === 'MODULE_NOT_FOUND') {
                TraceUtils.debug('Cannot find localization module' + libraryFile + '.');
                return str;
            }
            throw err;
        }
        try {
            if (Object.prototype.hasOwnProperty.call(libraries, lib)) {
                locLibrary = libraries[lib];
            } else {
                locLibrary = libraries[lib] = {};
            }
            locLibrary[locale] = require(libraryFile);
            // get localized text
            locText = locLibrary[locale][str] || str;
            // get arguments for final text
            args = Array.prototype.slice.call(arguments, 1);
            // replace the first arguments with the localized text
            args[0] = locText;
            // format text
            return sprintf.apply(sprintf, args);
        }
        catch (err) {
            if (err.code === 'ENOENT' || err.code === 'MODULE_NOT_FOUND') {
                TraceUtils.debug('Cannot find localization module' + libraryFile + '.');
                return str;
            }
            throw err;
        }
    }

    /**
     * Sets localization data for the specified locale
     * @param {string} locale - A string which represents the target locale
     * @param {Object} data - An object which represents a collection of value-key pairs that are going to be used as localization data
     * @param {boolean=} shouldMerge - A boolean value which indicates whether the specified localization data will be appended to existing localization data or not.
     * If parameter is missing the specified data will be merged.
     */
    setLocaleString(locale, data, shouldMerge) {
        const libraries = this[librariesProperty];
        // check if the given locale exists in application locales
        if (this.getCultures().indexOf(locale) < 0) {
            throw new Error('Invalid locale. The specified locale does not exist in application locales.');
        }
        // validate locale data libraries["global"]["en-us"]
        libraries[defaultLibProperty] = libraries[defaultLibProperty] || {};
        libraries[defaultLibProperty][locale] = libraries[defaultLibProperty][locale] || {};
        if (typeof shouldMerge === 'undefined' || shouldMerge) {
            _.assign(libraries[defaultLibProperty][locale], data);
        }
        else {
            libraries[defaultLibProperty][locale] = data;
        }
    }
}

/**
 * @class
 * @augments DefaultLocalizationStrategy
 */
class I18nLocalizationStrategy extends DefaultLocalizationStrategy {
    /**
     * @param {HttpApplication} app
     */
    constructor(app) {
        super(app);
        // get application locales and default locales
        const configuration = this.getApplication().getConfiguration();
        // get i18n options
        const options = _.assign({
            'locales': [ 'en' ],
            'defaultLocale': 'en',
            'directory': path.resolve(this.getApplication().getExecutionPath(), 'i18n'),
            'autoReload': false
        }, configuration.getSourceAt('settings/i18n'));
        // set options
        this[culturesProperty] = options.locales;
        this[defaultCultureProperty] = options.defaultLocale;
        i18n.configure(options);
    }

    /**
     * Returns the localized string of the given string
     * @param {string} locale - The target locale
     * @param {...*} str - The string or key which is going to be localized
     * @returns {string}
     */
    // eslint-disable-next-line no-unused-vars
    getLocaleString(locale, str) {
        return i18n.__.apply({
            locale: locale
        }, Array.prototype.slice.call(arguments, 1));
    }

    /**
     * Resolves localization file path based on the given locale
     * @param {string} locale
     * @returns {string}
     */
    resolveLocalePath(locale) {
        if (typeof locale !== 'string') {
            throw new Error('Invalid locale parameter. Expected string.');
        }
        return path.resolve(this.getApplication().getExecutionPath(), _.template('i18n/${locale}.json')({ locale: locale.substr(0, 2) }));
    }

    /**
     * Gets an array of strings which represents the available cultures
     * @returns {Array<string>}
     */
    getCultures() {
        return this[culturesProperty];
    }

    /**
     * Gets the default culture of an HTTP application
     * @public
     * @returns {string}
     */
    getDefaultCulture() {
        return this[defaultCultureProperty];
    }

    /**
     * Sets localization data for the specified locale
     * @param {string} locale - A string which represents the target locale
     * @param {Object} data - An object which represents a collection of value-key pairs that are going to be used as localization data
     * @param {boolean=} shouldMerge - A boolean value which indicates whether the specified localization data will be appended to existing localization data or not.
     * If parameter is missing the specified data will be merged.
     */
    // eslint-disable-next-line no-unused-vars
    setLocaleString(locale, data, shouldMerge) {
        // get catalog and merge data
        const catalog = i18n.getCatalog(locale);
        _.assign(catalog, data);
    }
}

export {
    LocalizationStrategy,
    DefaultLocalizationStrategy,
    I18nLocalizationStrategy
};
