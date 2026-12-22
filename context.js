// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
// noinspection ExceptionCaughtLocallyJS

const path = require('path');
const fs = require('fs');
const _ = require('lodash');
const url = require('url');
const { DefaultDataContext } = require('@themost/data');
const { HttpBadRequestError, HttpForbiddenError, HttpServerError, Args, ModuleLoaderStrategy } = require('@themost/common');
const { parseCookies } = require('./handlers/auth').AuthHandler;

/**
 * @class
 * @property {{extension:string,type:string}} mime - Gets an object which represents the mime type associated with this context.
 * @property {string} format - Gets a string which represents the response format of this context (e.g HTML, JSON, js etc.)
 */
class HttpContext extends DefaultDataContext {
    /**
     * Creates an instance of HttpContext class.
     * @param {HttpContextRequest} httpRequest
     * @param {ServerResponse} httpResponse
     */
    constructor(httpRequest, httpResponse) {
        super();

        /**
         * @type {HttpContextRequest}
         */
        this.request = httpRequest;
        /**
         *
         * @type {ServerResponse}
         */
        this.response = httpResponse;
        /**
         * @type {HttpApplication}
         */
        let __application__ = null;
        Object.defineProperty(this, 'application', {
            get: function () {
                return __application__;
            },
            set: function (value) {
                __application__ = value;
            }, configurable: false, enumerable: false
        });
        const self = this;
        Object.defineProperty(this, 'mime', {
            get: function () {
                let res = self.application.resolveMime(self.request.url);
                //if no extension is defined
                if (typeof res === 'undefined' || res === null) {
                    //resolve the defined mime type by filter application mime types
                    if (self.params && self.params.mime) {
                        res = self.getApplication().getConfiguration().mimes.find(function(x) {
                           return x.type === self.params.mime;
                        });
                    }
                    //or try to get accept header (e.g. text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8)
                    else if (self.request && self.request.headers) {
                        //get and split ACCEPT HTTP header
                        const accept = self.request.headers['accept'];
                        if (typeof accept === 'string') {
                            const arr = accept.split(';');
                            if (arr[0]) {
                                //get acceptable mime types
                                const mimes = arr[0].split(',');
                                if (mimes.length>0) {
                                    //try to find the application mime associated with the first acceptable mime type
                                    res = self.getApplication().getConfiguration().mimes.find(function(x) {
                                        return x.type === mimes[0];
                                    });
                                }
                            }
                        }
                    }
                }
                return res;
            }, configurable: false, enumerable: false
        });

        Object.defineProperty(this, 'format', {
            get: function () {
                // parse url
                const uri = url.parse(self.request.url);
                // check of current route has format parameter
                if (self.request.route && self.request.route.format) {
                    return self.request.route.format;
                }
                const result = path.extname(uri.pathname);
                if (result) {
                    return result.substr(1).toLowerCase();
                }
                else {
                    //get mime type
                    const mime = self.mime;
                    if (mime) {
                        //and return the extension associated with this mime
                        return mime.extension.substr(1).toLowerCase();
                    }
                }
                return null;
            }, configurable: false, enumerable: false
        });

        /**
         * Gets an object that represents HTTP query string variables.
         * @type {*}
         */
        this.querystring = {};
        /**
         * Gets an object that represents HTTP context parameters
         * @type {*}
         */
        this.params = {};

        /**
         * Gets an object that represents route data variables
         * @type {*}
         */
        let data = null;
        Object.defineProperty(this, 'data', {
            get: function () {
                if (data)
                    return data;
                data = { };
                if (self.request && self.request.routeData) {
                    for(const key in self.request.routeData) {
                        if (Object.prototype.hasOwnProperty.call(self.request.routeData, key)) {
                            data[key] = self.request.routeData[key];
                        }
                    }
                }
                return data;
            }, configurable: false, enumerable: false
        });
        /**
         * @property {*} cookies - Gets a collection of HTTP Request cookies
         */
        Object.defineProperty(this, 'cookies', {
            get: function () {
                const list = {},
                    rc = self.request.headers.cookie;
                rc && rc.split(';').forEach(function( cookie ) {
                    const parts = cookie.split('=');
                    list[parts.shift().trim()] = unescape(parts.join('='));
                });
                return list;
            }, configurable: false, enumerable: false
        });

        /**
         * Gets or sets the current user identity
         * @type {*}
         */
        this.user = null;
        /**
         * @type {string}
         * @private
         */
        this._culture = undefined;

        //class extension initiators
        if (typeof this.init === 'function') {
            //call init() method
            this.init();
        }
    }

    /**
     * Get an instance of HttpApplication class which represents the parent application of this context
     * @returns {HttpApplication}
     */
    getApplication() {
        return this.application;
    }

    /**
     * Get an instance of HttpApplication class which represents the parent application of this context
     * @returns {import('@themost/common').ConfigurationBase}
     */
    getConfiguration() {
        return this.application.getConfiguration();
    }

    getParam(name) {
        if (typeof name === 'string') {
            if (Object.prototype.hasOwnProperty.call(this, 'params')) {
                const params = this['params'];
                if (typeof params !== 'object') {
                    return;
                }
                if (Object.prototype.hasOwnProperty.call(params, name))
                    return params[name];
                //otherwise make a case insensitive search
                const re = new RegExp('^' + name + '$','i');
                const p = Object.keys(params).filter(function(x) { return re.test(x); })[0];
                if (p)
                    return params[p];
            }

        }
    }

    hasParam(name) {
        if (typeof name === 'string') {
            if (Object.prototype.hasOwnProperty.call(this, 'params')) {
                const params = this['params'];
                if (typeof params !== 'object') {
                    return false;
                }
                if (Object.prototype.hasOwnProperty.call(params, name))
                    return true;
                //otherwise make a case insensitive search
                const re = new RegExp('^' + name + '$','i');
                const p = Object.keys(params).filter(function(x) { return re.test(x); })[0];
                if (p)
                    return true;
            }
        }
        return false;
    }

    init() {
        //
    }

    /**
     * @param {string} name
     * @param {*=} value
     * @param {Date=} expires
     * @param {string=} domain
     * @param {string=} cookiePath
     * @returns {string|*}
     */
    cookie(name, value, expires, domain, cookiePath) {

        if (typeof value==='undefined')
        {
            if (this.request) {
                const cookies = parseCookies(this.request);
                return cookies[name];
            }
            else
                return null;
        }
        else {
            let cookieValue;
            if (value!=null) {
                cookieValue = name + '=' + value.toString();
                if (expires instanceof Date)
                    cookieValue += ';expires=' + expires.toUTCString();
            }
            else {
                cookieValue = name + '=;expires=' + new Date('1970-01-01').toUTCString();
            }
            //set default cookie path to root
            cookiePath = cookiePath || '/';
            //set cookie domain
            if (typeof domain === 'string')
                cookieValue += ';domain=' + domain;
            //set cookie path
            if (typeof cookiePath === 'string')
                cookieValue += ';path=' + cookiePath;
            //set cookie
            if (this.response) {
                this.response.setHeader('Set-Cookie',cookieValue);
            }
        }
    }

    /**
     * @param {string} name
     * @returns {*}
     */
    getCookie(name) {
        Args.notNull(this.request,"HTTP Request");
        const cookies = parseCookies(this.request);
        if (_.isNil(cookies)) {
            return;
        }
        return cookies[name];
    }

    /**
     * @param {*} p
     */
    moment(p) {
        const moment = require("moment"), locale = this.culture();
        return moment(p).locale(locale);
    }

    /**
     * @param {string} name - The name of the cookie to be added
     * @param {string|*} value - The value of the cookie
     * @param {Date=} expires - An optional parameter which sets cookie's expiration date. If this parameters is missing or is null a session cookie will be set.
     * @param {string=} domain - An optional parameter which sets the cookie's domain.
     * @param {string=} cpath - An optional parameter which sets the cookie's path. The default value is the root path.
     */
    setCookie(name, value, expires, domain, cpath) {
        if (typeof name !== 'string')
            throw 'Invalid argument. Argument [name] must be a string.';
        if (typeof value !== 'string')
            throw 'Invalid argument. Argument [value] must be a string.';
        this.cookie(name, value, expires, domain, cpath);
    }

    /**
     * Set a permanent cookie for user preferred language
     * @param lang - A string which represents the user preferred language e.g. en-US, en-GB etc
     */
    setLangCookie(lang) {
        this.cookie(".LANG", lang);
    }

    /**
     * @param {string} name - The name of the cookie to be deleted
     * @param {string=} domain - An optional parameter which indicates cookie's domain.
     * @param {string=} cpath - An optional parameter which indicates cookie's path. The default value is the root path.
     * @returns {string|undefined}
     */
    removeCookie(name, domain, cpath) {
        if (typeof name !== 'string')
            throw 'Invalid argument. Argument [name] must be a string.';

        this.cookie(name, null, null , domain, cpath);
    }

    /**
     * Executes the specified code in unattended mode.
     * @param {Function} fn
     * @param {Function} callback
     */
    unattended(fn, callback) {
        let self = this, interactiveUser;
        callback = callback || function() {};
        fn = fn || function() {};
        if (self._unattended) {
            try {
                fn.call(self, function(err, result) {
                    callback(err, result);
                });
            }
            catch(e) {
                callback(e);
            }
            return;
        }
        //get unattended execution account
        const account = self.getApplication().getAuthStrategy().getUnattendedExecutionAccount();
        //get interactive user
        if (this.user) {
            interactiveUser = _.assign({}, this.user);
            //setting interactive user
            self.interactiveUser = interactiveUser;
        }
        if (account) {
            self.user = { name:account, authenticationType:'Basic' };
        }
        try {
            self._unattended = true;
            fn.call(self, function(err, result) {
                //restore user
                if (interactiveUser) {
                    self.user = _.assign({ }, interactiveUser);
                }
                delete self.interactiveUser;
                delete self._unattended;
                callback(err, result);
            });
        }
        catch(e) {
            //restore user
            if (interactiveUser) {
                self.user = _.assign({ }, interactiveUser);
            }
            delete self.interactiveUser;
            delete self._unattended;
            callback(e);
        }
    }

    /**
     * Gets or sets the current culture
     * @param {String=} value
     */
    culture(value) {
        const self = this;
        if (typeof value === 'undefined') {
            // if context culture is already defined
            if (this._culture)
            {
                // return this culture
                return this._culture;
            }
            // get available cultures
            const cultures = this.getApplication().getLocalizationStrategy().getCultures();
            // get default culture
            const defaultCulture = this.getApplication().getLocalizationStrategy().getDefaultCulture();
            let lang = defaultCulture;
            // check HTTP cookie .LANG value
            if (typeof self.cookie(".LANG") === "string") {
                lang = self.cookie(".LANG");
            }
            // check [lang] HTTP request param
            else if (self.params && self.params.lang) {
                lang = self.params.lang;
            }
            // check request HTTP header [accept-language]
            else if (self.request && self.request.headers && self.request.headers['accept-language']) {
                const langs = self.request.headers['accept-language'].split(';');
                if (langs.length>0) {
                    lang = langs[0].split(',')[0] || defaultCulture;
                }
            }
            // if current language is defined in context
            if (lang) {
                // validate culture in application cultures
                const findCulture = _.find(cultures, function(x) {
                    return (x === lang.toLowerCase()) || (x.substr(0,2) === lang.toLowerCase().substr(0,2));
                });
                // if user culture exists
                if (findCulture) {
                    // set context culture
                    this._culture = findCulture;
                    // and finally return culture
                    return this._culture;
                }
            }
            //otherwise use default culture
            this._culture = defaultCulture;
            // and return
            return this._culture;
        }
        else {
            this._culture = value;
        }
    }

    /**
     * Performs cross-site request forgery validation against the specified token
     * @param {string=} csrfToken
     */
    validateAntiForgeryToken(csrfToken) {
        const self = this;
        if (typeof csrfToken === 'undefined') {
            //try to get token from params
            if (typeof self.params !== 'undefined')
                csrfToken = self.params['_CSRFToken'];
        }
        if (typeof csrfToken !== 'string')
            throw new HttpBadRequestError('Bad request. Invalid cross-site request forgery token.');
        if (csrfToken.length === 0)
            throw new HttpBadRequestError('Bad request. Empty cross-site request forgery token.');
        try {
            let cookies = self.cookies, csrfCookieToken, csrfRequestToken;
            if (cookies['.CSRF']) {
                //try to decrypt cookie token
                try {
                    csrfCookieToken = JSON.parse(self.getApplication().getEncryptionStrategy().decrypt(cookies['.CSRF']));
                }
                catch(e) {
                    throw new HttpBadRequestError('Bad request.Invalid cross-site request forgery data.');
                }
                //then try to decrypt the token provided
                try {
                    csrfRequestToken = JSON.parse(self.getApplication().getEncryptionStrategy().decrypt(csrfToken));
                }
                catch(e) {
                    throw new HttpBadRequestError('Bad request.Invalid cross-site request forgery data.');
                }
                if ((typeof csrfCookieToken === 'object') && (typeof csrfRequestToken === 'object')) {

                    let valid = true, tokenExpiration = 60;
                    //1. validate token equality
                    for(const key in csrfCookieToken) {
                        if (Object.prototype.hasOwnProperty.call(csrfCookieToken, key)) {
                            if (csrfCookieToken[key]!==csrfRequestToken[key]) {
                                valid = false;
                                break;
                            }
                        }
                    }
                    if (valid===true) {
                        //2. validate timestamp
                        const timestamp = new Date(csrfCookieToken.date);
                        const diff = Math.abs((new Date())-timestamp);
                        if (diff<0) {
                            valid=false;
                        }
                        if (valid) {
                            tokenExpiration = self.getApplication().getConfiguration().getSourceAt('settings/auth/csrfExpiration') || 60;
                            if (diff>tokenExpiration*60*1000)
                                valid=false;
                        }
                    }
                    if (valid)
                        return;

                }
                throw new HttpBadRequestError('Bad request. A cross-site request forgery was detected.');
            }
            else {
                throw new HttpBadRequestError('Bad request.Missing cross-site request forgery data.');
            }
        }
        catch(err) {
            if (err.statusCode)
                throw err;
            throw new HttpServerError('Request validation failed.');
        }
    }

    /**
     * @param {string} file
     */
    writeFile(file) {
        const response = this.response;
        //check if file exists
        if (!fs.existsSync(file))
            throw new HttpForbiddenError();
        //get file extension
        const extensionName = path.extname(file);
        //and try to find this extension to MIME types

        //get MIME collection
        let contentType = null;
        const mime = _.find(this.getApplication().getConfiguration().mimes,function (x) {
            return (x.extension === extensionName);
        });
        if (mime)
            contentType = mime.type;
        //throw exception (MIME not found)
        if (contentType == null)
            throw new HttpForbiddenError();

        fs.readFile(file, "binary", function (err, stream) {
            if (err) {
                //todo:raise application asynchronous error
                response.writeHead(500, {'Content-Type': 'text/plain'});
                response.write('500 Internal Server Error');
                response.end();
                return;
            }
            response.writeHead(200, {'Content-Type': contentType});
            response.write(stream, "binary");
            response.end();
        });
    }

    /**
     * Checks whether the HTTP method of the current request is equal or not to the given parameter.
     * @param {String|Array} method - The HTTP method (GET, POST, PUT, DELETE)
     * */
    is(method) {
        const self = this;
        if (self.request == null)
            return false;
        if (_.isArray(method)) {
            return (method.filter(function(x) { return self.request.method.toUpperCase() === x.toUpperCase(); }).length>0);
        }
        else {
            if (typeof method !== 'string')
                return false;
            if (method === '*')
                return true;
            return (self.request.method.toUpperCase() === method.toUpperCase());
        }
    }

    isPost() {
        return this.is('POST');
    }

    /**
     * @param {String|Array} method
     * @param {Function} fn
     * @returns {HttpContext}
     */
    handle(method, fn) {
        const self = this;
        if (self.is(method)) {
            self.handled = true;
            process.nextTick(function () {
                fn.call(self);
            });
        }
        return self;
    }

    /**
     * Handles context error by executing the given callback
     * @param {Function} callback
     */
    catch(callback) {
        const self = this;
        callback = callback || function() {};
        self.once("error", function(ev) {
            return callback.call(self, ev.error);
        });
        return self;
    }

    /**
     * @param {Function} fn
     * @returns {HttpContext}
     */
    unhandle(fn) {
        if (!this.handled) {
            fn.call(this);
        }
        return this;
    }

    /**
     * Invokes the given function if the current HTTP method is equal to POST
     * @param {Function} fn
     * @returns {HttpContext}
     */
    handlePost(fn) {
        return this.handle('POST', fn);
    }

    /**
     * Invokes the given function if the current HTTP method is equal to GET
     * @param {Function} fn
     * @returns {HttpContext}
     */
    handleGet(fn) {
        return this.handle('GET', fn);
    }

    /**
     * Invokes the given function if the current HTTP method is equal to PUT
     * @param {Function} fn
     * @returns {HttpContext}
     */
    handlePut(fn) {
        return this.handle('PUT', fn);
    }

    /**
     * Invokes the given function if the current HTTP method is equal to PUT
     * @param {Function} fn
     */
    handleDelete(fn) {
        return this.handle('DELETE', fn);
    }

    /**
     * Gets or sets the current HTTP handler
     * @param {Object=} value
     * @returns {Function|Object}
     */
    currentHandler(value) {
        if (value === undefined) {
            return this.request.currentHandler;
        }
        else {
            this.request.currentHandler = value;
        }
    }

    /**
     * Translates the given string to the language specified in this context
     * @param {...string} text - The string to translate
     * @returns {string}
     */
    /* eslint-disable-next-line no-unused-vars */
    translate(text) {
        // get arguments and append culture as first argument
        const args = Array.prototype.slice.call(arguments);
        args.unshift(this.culture());
        // get localization strategy
        const strategy = this.getApplication().getLocalizationStrategy();
        // get locale string
        return strategy.getLocaleString.apply(strategy, args);
    }

    /**
     * Creates an instance of a view engine based on the given extension (e.g. ejs, md etc)
     * @param {string} extension
     * @returns {*}
     */
    engine(extension) {
        const item = _.find(this.application.getConfiguration().engines, function(x) {
            return x.extension===extension;
        });
        if (item) {
            const moduleLoader = this.getApplication().getConfiguration().getStrategy(ModuleLoaderStrategy);
            let engineModule;
            if (/^@themost\/web\//.test(item.type)) {
                engineModule = require(item.type.replace(/^@themost\/web\//,"./"));
            }
            else {
                engineModule = _.isObject(moduleLoader) ? moduleLoader.require(item.type) : require(item.type);
            }
            if (typeof engineModule.createInstance !== 'function') {
                throw new Error('Invalid view engine module.')
            }
            return engineModule.createInstance(this);
        }
    }

    /**
     * Resolves an application relative url starting with a tilde e.g. ~/orders/index.html
     * @param {string} appRelativeUrl
     */
    resolveUrl(appRelativeUrl) {
        return this.getApplication().resolveUrl(appRelativeUrl);
    }
}

function createInstance(request, response) {
    return new HttpContext(request, response);
}

module.exports = {
    HttpContext,
    createInstance
}
