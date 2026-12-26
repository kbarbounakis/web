// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {
    HttpError,
    HttpServerError,
    HttpNotFoundError,
    Args,
    TraceUtils,
    LangUtils,
    SequentialEventEmitter
} from '@themost/common';
import _ from 'lodash';
import { HttpJsonResult, HttpRedirectResult } from './mvc';
import path from 'path';
import fs from 'fs';
import ejs from 'ejs';
import url from 'url';
import http from 'http';
import { DataConfigurationStrategy } from '@themost/data';
import querystring from 'querystring';
import crypto from 'crypto';
import https from 'https';
import os from 'os';
import cluster from 'cluster';
import DEFAULT_APP_CONFIGURATION from './resources/app.json';
import Symbol from 'symbol';
import { HttpHandler, HttpApplicationService } from './types';
import { AuthStrategy, DefaultAuthStrategy, EncryptionStrategy, DefaultEncryptionStrategy, StaticHandler } from './handlers';
import { getHandlerModule } from './handler-module';
import { CacheStrategy, DefaultCacheStrategy } from './cache';
import { LocalizationStrategy, DefaultLocalizationStrategy } from './localization';
import { HttpConfiguration } from './config';
import { HttpContext } from './context';

const executionPathProperty = Symbol('executionPath');
const configPathProperty = Symbol('configPath');
const configProperty = Symbol('config');
const currentProperty = Symbol('current');
const servicesProperty = Symbol('services');

const DEFAULT_HTML_ERROR = fs.readFileSync(path.resolve(__dirname, 'http-error.html.ejs'), 'utf8');

/**
 * @classdesc ApplicationOptions class describes the startup options of a MOST Web Framework application.
 * @class
 * @property {number} port - The HTTP binding port number.
 * The default value is either PORT environment variable or 3000.
 * @property {string} bind - The HTTP binding ip address or hostname.
 * The default value is either IP environment variable or 127.0.0.1.
 * @property {number|string} cluster - A number which represents the number of clustered applications.
 * The default value is zero (no clustering). If cluster is 'auto' then the number of clustered applications
 * depends on hardware capabilities (number of CPUs).
 @example
 //load module
 var web = require("most-web");
 //start server
 web.current.start({ port:80, bind:"0.0.0.0",cluster:'auto' });
 @example
 //Environment variables already set: IP=198.51.100.0 PORT=80
 var web = require("most-web");
 web.current.start();
 */
// eslint-disable-next-line no-unused-vars
class ApplicationOptions {
    constructor() {
        //
    }
}

/**
 * Abstract class that represents a data context
 * @class
 */
class HttpDataContext {
    constructor() {
        //
    }

    /**
     * @returns {*}
     */
    db() {
        return null;
    }

    /**
     * @param {string} name
     * @returns {import('@themost/data').DataModel}
     */
    // eslint-disable-next-line no-unused-vars
    model(name) {
        return null;
    }

    /**
     * @param {string} type
     * @returns {*}
     */
    // eslint-disable-next-line no-unused-vars
    dataTypes(type) {
        return null;
    }
}

/**
 * @class
 * @augments HttpApplicationService
 */
class HttpContextProvider extends HttpApplicationService {
    /**
     * @param {HttpApplication} app
     */
    constructor(app) {
        super(app);
    }

    /**
     * @returns {HttpContext}
     */
    create(req, res) {
        const context = new HttpContext(req,res);
        //set context application
        context.application = this.getApplication();
        return context;
    }
}

/**
 * @class
 * @augments SequentialEventEmitter
 */
class HttpApplication extends SequentialEventEmitter {
    /**
     * @param {string=} executionPath
     */
    constructor(executionPath) {
        super();

        //Sets the current execution path
        this[executionPathProperty] = _.isNil(executionPath) ? path.join(process.cwd()) : path.resolve(executionPath);
        //Gets the current application configuration path
        this[configPathProperty] = _.isNil(executionPath) ? path.join(process.cwd(), 'config') : path.resolve(executionPath, 'config');
        //initialize services
        this[servicesProperty] = { };
        //set configuration
        this[configProperty] = new HttpConfiguration(this[configPathProperty]);
        /**
         * Gets or sets a collection of application handlers
         * @type {Array}
         */
        this.handlers = [];
        const self = this;
        //initialize handlers collection
        const configurationHandlers = this.getConfiguration().handlers;
        const defaultHandlers = DEFAULT_APP_CONFIGURATION.handlers;
        for (let i = 0; i < defaultHandlers.length; i++) {
            (function(item) {
                if (typeof configurationHandlers.filter(function(x) { return x.name === item.name; })[0] === 'undefined') {
                    configurationHandlers.push(item);
                }
            })(defaultHandlers[i]);
        }
        _.forEach(configurationHandlers, function (handlerConfiguration) {
            try {
                let handlerPath = handlerConfiguration.type;
                if (/^\//.test(handlerPath)) {
                    handlerPath = self.mapPath(handlerPath);
                }
                const handlerModule = getHandlerModule(handlerPath) || require(handlerPath);
                if (handlerModule) {
                    //if module exports a constructor
                    if (typeof handlerModule === 'function') {
                        self.handlers.push(new handlerModule());
                    }
                    //else if module exports a method called createInstance()
                    else if (typeof handlerModule.createInstance === 'function') {
                        //call createInstance
                        const handler = handlerModule.createInstance();
                        if (handler) {
                            self.handlers.push(handler);
                        }
                    }
                    else {
                        TraceUtils.log('The specified handler (%s) cannot be instantiated. The module does not export a class constructor or createInstance() function.', handlerConfiguration.name);
                    }
                }
            }
            catch (err) {
                throw new Error('The specified handler ' + handlerConfiguration.name + ' cannot be loaded.' + err.message);
            }
        });
        //set default context provider
        self.useService(HttpContextProvider);
        //set authentication strategy
        self.useStrategy(AuthStrategy, DefaultAuthStrategy);
        //set cache strategy
        self.useStrategy(CacheStrategy, DefaultCacheStrategy);
        //set encryption strategy
        self.useStrategy(EncryptionStrategy, DefaultEncryptionStrategy);
        //set localization strategy
        self.useStrategy(LocalizationStrategy, DefaultLocalizationStrategy);
        //set authentication strategy
        self.getConfiguration().useStrategy(DataConfigurationStrategy, DataConfigurationStrategy);
        /**
         * Gets or sets a boolean that indicates whether the application is in development mode
         * @type {boolean}
         */
        this.development = (process.env.NODE_ENV === 'development');
        /**
         *
         * @type {{html, text, json, unauthorized}|*}
         */
        this.errors = httpApplicationErrors(this);

        Object.defineProperty(this, 'configuration', {
            enumerable: false,
            configurable: true,
            get: function() {
                return this[configProperty];
            }
        });

    }

    /**
     * @returns {HttpApplication}
     */
    static getCurrent() {
        if (typeof HttpApplication[currentProperty] === 'object') {
            return HttpApplication[currentProperty];
        }
        HttpApplication[currentProperty] = new HttpApplication();
        return HttpApplication[currentProperty];
    }

    /**
     * @returns {HttpConfiguration}
     */
    getConfiguration() {
        return this[configProperty];
    }

    /**
     * @returns {EncryptionStrategy}
     */
    getEncryptionStrategy() {
        return this.getStrategy(EncryptionStrategy);
    }

    /**
     * @returns {AuthStrategy}
     */
    getAuthStrategy() {
        return this.getStrategy(AuthStrategy);
    }

    /**
     * @returns {LocalizationStrategy}
     */
    getLocalizationStrategy() {
        return this.getStrategy(LocalizationStrategy);
    }

    getExecutionPath() {
        return this[executionPathProperty];
    }

    /**
     * Resolves the given path
     * @param {string} arg
     */
    mapExecutionPath(arg) {
        Args.check(_.isString(arg),'Path must be a string');
        return path.resolve(this.getExecutionPath(), arg);
    }

    /**
     * Sets static content root directory
     * @param {string} rootDir
     */
    useStaticContent(rootDir) {
        /**
         * @type {StaticHandler}
         */
        const staticHandler = _.find(this.handlers, function(x) {
           return x.constructor === StaticHandler;
        });
        if (typeof staticHandler === 'undefined') {
            throw new Error('An instance of StaticHandler class cannot be found in application handlers');
        }
        staticHandler.rootDir = rootDir;
        return this;
    }

    getConfigurationPath() {
        return this[configPathProperty];
    }

    /**
     * Initializes application configuration.
     * @return {HttpApplication}
     */
    init() {
        return this;
    }

    /**
     * Returns the path of a physical file based on a given URL.
     * @param {string} s
     */
    mapPath(s) {
        const uri = url.parse(s).pathname;
        return path.join(this[executionPathProperty], uri);
    }

    /**
     * Converts an application URL into one that is usable on the requesting client. A valid application relative URL always start with "~/".
     * If the relativeUrl parameter contains an absolute URL, the URL is returned unchanged.
     * Note: An HTTP application base path may be set in settings/app/base configuration section. The default value is "/".
     * @param {string} appRelativeUrl - A string which represents an application relative URL like ~/login
     */
    resolveUrl(appRelativeUrl) {
        if (/^~\//.test(appRelativeUrl)) {
            let base = this.getConfiguration().getSourceAt("settings/app/base") || "/";
            base += /\/$/.test(base) ? '' : '/';
            return appRelativeUrl.replace(/^~\//, base);
        }
        return appRelativeUrl;
    }

    /**
     * Resolves ETag header for the given file. If the specified does not exist or is invalid returns null.
     * @param {string=} file - A string that represents the file we want to query
     * @param {function(Error,string=)} callback
     */
    resolveETag(file, callback) {
        fs.exists(file, function(exists) {
            try {
                if (exists) {
                    fs.stat(file, function(err, stats) {
                        if (err) {
                            callback(err);
                        }
                        else {
                            if (!stats.isFile()) {
                                callback(null);
                            }
                            else {
                                //validate if-none-match
                                const md5 = crypto.createHash('md5');
                                md5.update(stats.mtime.toString());
                                const result = md5.digest('base64');
                                callback(null, result);

                            }
                        }
                    });
                }
                else {
                    callback(null);
                }
            }
            catch (e) {
                callback(null);
            }
        });
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @param {HttpContext} context
     * @param {string} executionPath
     * @param {function(Error, Boolean)} callback
     */
    unmodifiedRequest(context, executionPath, callback) {
        try {
            const requestETag = context.request.headers['if-none-match'];
            if (typeof requestETag === 'undefined' || requestETag == null) {
                callback(null, false);
                return;
            }
            HttpApplication.prototype.resolveETag(executionPath, function(err, result) {
                callback(null, (requestETag===result));
            });
        }
        catch (err) {
            TraceUtils.error(err);
            callback(null, false);
        }
    }

    /**
     * @param request {string|IncomingMessage}
     * @returns {*}
     * */
    resolveMime(request) {
        let extensionName;
        if (typeof request=== 'string') {
            //get file extension
            extensionName = path.extname(request);
        }
        else if (typeof request=== 'object') {
            //get file extension
            extensionName = path.extname(request.url);
        }
        else {
            return;
        }
        return _.find(this.getConfiguration().mimes, function(x) {
            return (x.extension === extensionName);
        });
    }

    /**
     *
     * @param {HttpContext} context
     * @param {Function} callback
     */
    processRequest(context, callback) {
        const self = this;
        if (typeof context === 'undefined' || context == null) {
            callback.call(self);
        }
        else {
            //1. beginRequest
            context.emit('beginRequest', context, function (err) {
                if (err) {
                    callback.call(context, err);
                }
                else {
                    //2. validateRequest
                    context.emit('validateRequest', context, function (err) {
                        if (err) {
                            callback.call(context, err);
                        }
                        else {
                            //3. authenticateRequest
                            context.emit('authenticateRequest', context, function (err) {
                                if (err) {
                                    callback.call(context, err);
                                }
                                else {
                                    //4. authorizeRequest
                                    context.emit('authorizeRequest', context, function (err) {
                                        if (err) {
                                            callback.call(context, err);
                                        }
                                        else {
                                            //5. mapRequest
                                            context.emit('mapRequest', context, function (err) {
                                                if (err) {
                                                    callback.call(context, err);
                                                }
                                                else {
                                                    //5b. postMapRequest
                                                    context.emit('postMapRequest', context, function(err) {
                                                        if (err) {
                                                            callback.call(context, err);
                                                        }
                                                        else {
                                                            //process HEAD request
                                                            if (context.request.method==='HEAD') {
                                                                //7. endRequest
                                                                context.emit('endRequest', context, function (err) {
                                                                    callback.call(context, err);
                                                                });
                                                            }
                                                            else {
                                                                //6. processRequest
                                                                if (context.request.currentHandler != null)
                                                                    context.request.currentHandler.processRequest(context, function (err) {
                                                                        if (err) {
                                                                            callback.call(context, err);
                                                                        }
                                                                        else {
                                                                            //7. endRequest
                                                                            context.emit('endRequest', context, function (err) {
                                                                                callback.call(context, err);
                                                                            });
                                                                        }
                                                                    });
                                                                else {
                                                                    const er = new HttpNotFoundError();
                                                                    if (context.request && context.request.url) {
                                                                        er.resource = context.request.url;
                                                                    }
                                                                    callback.call(context, er);
                                                                }
                                                            }

                                                        }
                                                    });
                                                }
                                            });
                                        }
                                    });
                                }
                            });
                        }
                    });
                }
            });
        }
    }

    /**
     * Gets the default data context based on the current configuration
     * @returns {*}
     */
    db() {
        const config = this.getConfiguration();
        if ((config.adapters === null) || (config.adapters.length === 0))
            throw new Error('Data adapters configuration settings are missing or cannot be accessed.');
        let adapter = null;
        if (config.adapters.length === 1) {
            //there is only one adapter so try to instantiate it
            adapter = config.adapters[0];
        }
        else {
            adapter = _.find(config.adapters,function (x) {
                return x.default;
            });
        }
        if (adapter === null)
            throw new Error('There is no default data adapter or the configuration is incorrect.');
        //try to instantiate adapter
        if (!adapter.invariantName)
            throw new Error('The default data adapter has no invariant name.');
        const adapterType = config.adapterTypes[adapter.invariantName];
        if (adapterType == null)
            throw new Error('The default data adapter type cannot be found.');
        if (typeof adapterType.createInstance === 'function') {
            return adapterType.createInstance(adapter.options);
        }
        else if (adapterType.require) {
            const m = require(adapterType.require);
            if (typeof m.createInstance === 'function') {
                return m.createInstance(adapter.options);
            }
            throw new Error('The default data adapter cannot be instantiated. The module provided does not export a function called createInstance().')
        }
    }

    /**
     * @returns {HttpContextProvider}
     */
    getContextProvider() {
        return this.getService(HttpContextProvider);
    }

    /**
     * Creates an instance of HttpContext class.
     * @param {import('http').IncomingMessage} request
     * @param {import('http').ServerResponse} response
     * @returns {HttpContext}
     */
    createContext(request, response) {
        const context = this.getContextProvider().create(request, response);
        //set context application
        context.application = this;
        //set handler events
        for (let i = 0; i < HttpHandler.Events.length; i++) {
            let eventName = HttpHandler.Events[i];
            for (let j = 0; j < this.handlers.length; j++) {
                let handler = this.handlers[j];
                if (typeof handler[eventName] === 'function') {
                    context.on(eventName, handler[eventName].bind(handler));
                }
            }
        }
        return context;
    }

    /**
     * @param {*} options
     * @param {*} data
     * @param {Function} callback
     */
    executeExternalRequest(options, data, callback) {
        //make request
        const opts = (typeof options==='string') ? url.parse(options) : options,
            httpModule = (opts.protocol === 'https:') ? https : http;
        const req = httpModule.request(opts, function(res) {
            res.setEncoding('utf8');
            let data = '';
            res.on('data', function (chunk) {
                data += chunk;
            });
            res.on('end', function(){
                const result = {
                    statusCode: res.statusCode,
                    headers: res.headers,
                    body:data,
                    encoding:'utf8'
                };
                /**
                 * destroy sockets (manually close an unused socket) ?
                 */
                callback(null, result);
            });
        });
        req.on('error', function(e) {
            //return error
            callback(e);
        });
        if(data)
        {
            if (typeof data ==="object" )
                req.write(JSON.stringify(data));
            else
                req.write(data.toString());
        }
        req.end();
    }

    /**
     * Executes an internal process
     * @param {function(HttpContext): void} fn
     */
    execute(fn) {
        const request = createRequestInternal.call(this);
        fn.call(this, this.createContext(request, createResponseInternal.call(this,request)));
    }

    /**
     * Executes an internal process asynchronously
     * @param {function(HttpContext): Promise<void>} fnAsync
     */
    executeAsync(fnAsync) {
        const req = createRequestInternal.call(this);
        const res = createResponseInternal.call(this, req);
        return fnAsync.call(this, this.createContext(req, res));
    }

    /**
     * Executes an unattended internal process
     * @param {Function} fn
     */
    unattended(fn) {
        //create context
        const request = createRequestInternal.call(this), context =  this.createContext(request, createResponseInternal.call(this,request));
        //get unattended account
        const account = this.getAuthStrategy().getUnattendedExecutionAccount();
        //set unattended execution account
        if (typeof account !== 'undefined' || account!==null) {
            context.user = { name: account, authenticationType: 'Basic'};
        }
        //execute internal process
        fn.call(this, context);
    }

    /**
     * Load application extension
     */
    extend(extension) {
        if (typeof extension === 'undefined')
        {
            //register all application extensions
            const extensionFolder = this.mapPath('/extensions');
            if (fs.existsSync(extensionFolder)) {
                const arr = fs.readdirSync(extensionFolder);
                for (let i = 0; i < arr.length; i++) {
                    if (path.extname(arr[i])==='.js')
                        require(path.join(extensionFolder, arr[i]));
                }
            }
        }
        else {
            //register the specified extension
            if (typeof extension === 'string') {
                const extensionPath = this.mapPath('/extensions/' + extension + '.js');
                if (fs.existsSync(extensionPath)) {
                    //load extension
                    require(extensionPath);
                }
            }
        }
        return this;
    }

    /**
     *
     * @param {*|string} options
     * @param {Function} callback
     */
    executeRequest(options, callback) {
        const opts = { };
        if (typeof options === 'string') {
            _.assign(opts, { url:options });
        }
        else {
            _.assign(opts, options);
        }
        const request = createRequestInternal.call(this,opts),
            response = createResponseInternal.call(this,request);
        if (!opts.url) {
            callback(new Error('Internal request url cannot be empty at this context.'));
            return;
        }
        if (opts.url.indexOf('/') !== 0)
        {
            const uri = url.parse(opts.url);
            opts.host = uri.host;
            opts.hostname = uri.hostname;
            opts.path = uri.path;
            opts.port = uri.port;
            //execute external request
            this.executeExternalRequest(opts,null, callback);
        }
        else {
            //todo::set cookie header (for internal requests)
            /*
            IMPORTANT: set response Content-Length to -1 in order to force the default HTTP response format.
            if the content length is unknown (server response does not have this header)
            in earlier version of Node.js <0.11.9 the response contains by default a hexadecimal number that
            represents the content length. This number appears exactly after response headers and before response body.
            If the content length is defined the operation omits this hexadecimal value
            e.g. the wrong or custom formatted response
            HTTP 1.1 Status OK
            Content-Type: text/html
            ...
            Connection: keep-alive

            6b8

            <html><body>
            ...
            </body></html>
            e.g. the standard format
             HTTP 1.1 Status OK
             Content-Type: text/html
             ...
             Connection: keep-alive

             <html><body>
             ...
             </body></html>
            */
            response.setHeader('Content-Length',-1);
            handleRequestInternal.call(this, request, response, function(err) {
                if (err) {
                    callback(err);
                }
                else {
                    try {
                        //get statusCode
                        const statusCode = response.statusCode;
                        //get headers
                        const headers = {};
                        if (response._header) {
                            const arr = response._header.split('\r\n');
                            for (let i = 0; i < arr.length; i++) {
                                let header = arr[i];
                                if (header) {
                                    let k = header.indexOf(':');
                                    if (k>0) {
                                        headers[header.substr(0,k)] = header.substr(k+1);
                                    }
                                }
                            }
                        }
                        //get body
                        let body = null;
                        let encoding = null;
                        if (_.isArray(response.output)) {
                            if (response.output.length>0) {
                                body = response.output[0].substr(response._header.length);
                                encoding = response.outputEncodings[0];
                            }
                        }
                        //build result (something like ServerResponse)
                        const result = {
                            statusCode: statusCode,
                            headers: headers,
                            body:body,
                            encoding:encoding
                        };
                        callback(null, result);
                    }
                    catch (e) {
                        callback(e);
                    }
                }
            });
        }
    }

    /**
     * @param {ApplicationOptions|*=} options
     * @param {Function=} callback
     */
    start(options, callback) {
        callback = callback || function() { };
        options = options || { };
        if (options.cluster) {
            let clusters = 1;
            //check if options.cluster="auto"
            if (/^auto$/i.test(options.cluster)) {
                clusters = os.cpus().length;
            }
            else {
                //get cluster number
                clusters = LangUtils.parseInt(options.cluster);
            }
            if (clusters>1) {
                if (cluster.isMaster) {
                    //get debug argument (if any)
                    const debug = process.execArgv.filter(function(x) { return /^--debug(-brk)?=\d+$/.test(x); })[0];
                    let debugPort;
                    if (debug) {
                        //get debug port
                        debugPort = parseInt(/^--debug(-brk)?=(\d+)$/.exec(debug)[2]);
                        cluster.setupMaster({
                            execArgv: process.execArgv.filter(function(x) { return !/^--debug(-brk)?=\d+$/.test(x); })
                        });
                    }
                    for (let i = 0; i < clusters; i++) {
                        if (debug) {
                            if (/^--debug-brk=/.test(debug))
                                cluster.settings.execArgv.push('--debug-brk=' + (debugPort + i));
                            else
                                cluster.settings.execArgv.push('--debug=' + (debugPort + i));
                        }
                        cluster.fork();
                        if (debug) cluster.settings.execArgv.pop();
                    }
                } else {
                    startInternal.bind(this)(options, callback);
                }
            }
            else {
                startInternal.bind(this)(options, callback);
            }
        }
        else {
            startInternal.bind(this)(options, callback);
        }
    }

    /**
     * Registers HttpApplication as express framework middleware
     */
    runtime() {
        const self = this;

        function nextError(context, err) {
            //handle context error event
            if (context.listeners('error').length > 0) {
                return context.emit('error', { error:err }, function() {
                    context.finalize(function() {
                        if (context.response) {
                            context.response.end();
                        }
                    });
                });
            }
            if (self.listeners('error').length === 0) {
                onError.bind(self)(context, err, function () {
                    if (context == null) {
                        return;
                    }
                    context.finalize(function() {
                        if (context.response) {
                            context.response.end();
                        }
                    });
                });
            }
            else {
                //raise application error event
                self.emit('error', { context:context, error:err }, function() {
                    if (context == null) {
                        return;
                    }
                    context.finalize(function() {
                        if (context.response) {
                            context.response.end();
                        }
                    });
                });
            }
        }

        return function runtimeParser(req, res, next) {
            //create context
            const context = self.createContext(req,res);
            context.request.on('close', function() {
                //finalize data context
                if (context) {
                    context.finalize(function() {
                        //
                    });
                }
            });
            //process request
            self.processRequest(context, function(err) {
                if (err) {
                    if (typeof next === 'function') {
                        return context.finalize(function() {
                            return next(err);
                        });
                    }
                    return nextError(context, err);
                }
                return context.finalize(function() {
                    if (context.response.writableEnded === false) {
                        context.response.end();
                    }
                });
            });
        };
    }

    /**
     * Registers an application controller
     * @param {string} name
     * @param {Function|HttpControllerConfiguration} controllerCtor
     * @returns HttpApplication
     */
    useController(name, controllerCtor) {
        Args.notString(name,"Controller Name");
        Args.notFunction(controllerCtor,"Controller constructor");
        //get application controllers or default
        const controllers = this.getConfiguration().getSourceAt('controllers') || { };
        //set application controller
        controllers[name] = controllerCtor;
        if (typeof controllerCtor.configure === 'function') {
            controllerCtor.configure(this);
        }
        //apply changes
        this.getConfiguration().setSourceAt('controllers', controllers);
        return this;
    }

    /**
     * Registers an application strategy e.g. a singleton service which to be used in application context
     * @param {Function} serviceCtor
     * @param {Function} strategyCtor
     * @returns HttpApplication
     */
    useStrategy(serviceCtor, strategyCtor) {
        Args.notFunction(strategyCtor,"Service constructor");
        Args.notFunction(strategyCtor,"Strategy constructor");
        this[servicesProperty][serviceCtor.name] = new strategyCtor(this);
        return this;
    }

    /**
     * Register a service type in application services
     * @param {Function} serviceCtor
     * @returns HttpApplication
     */
    useService(serviceCtor) {
        Args.notFunction(serviceCtor,"Service constructor");
        this[servicesProperty][serviceCtor.name] = new serviceCtor(this);
        return this;
    }

    /**
     * @param {Function} serviceCtor
     * @returns {boolean}
     */
    hasStrategy(serviceCtor) {
        Args.notFunction(serviceCtor,"Service constructor");
        return this[servicesProperty].hasOwnProperty(serviceCtor.name);
    }

    /**
     * @param {Function} serviceCtor
     * @returns {boolean}
     */
    hasService(serviceCtor) {
        Args.notFunction(serviceCtor,"Service constructor");
        return this[servicesProperty].hasOwnProperty(serviceCtor.name);
    }

    /**
     * Gets an application strategy based on the given base service type
     * @param {Function} serviceCtor
     * @return {*}
     */
    getStrategy(serviceCtor) {
        Args.notFunction(serviceCtor,"Service constructor");
        return this[servicesProperty][serviceCtor.name];
    }

    /**
     * Gets an application service based on the given base service type
     * @param {Function} serviceCtor
     * @return {*}
     */
    getService(serviceCtor) {
        Args.notFunction(serviceCtor,"Service constructor");
        return this[servicesProperty][serviceCtor.name];
    }
}

/**
 * @private
 * @this HttpApplication
 * @param {IncomingMessage} request
 * @param {ServerResponse} response
 * @param callback
 */
function handleRequestInternal(request, response, callback)
{
    const self = this, context = self.createContext(request, response);
    //add query string
    if (request.url.indexOf('?') > 0)
        _.assign(context.params, querystring.parse(request.url.substring(request.url.indexOf('?') + 1)));
    //add form
    if (request.form)
        _.assign(context.params, request.form);
    //add files
    if (request.files)
        _.assign(context.params, request.files);

    self.processRequest(context, function (err) {
        if (err) {
            if (self.listeners('error').length === 0) {
                onError.bind(self)(context, err, function () {
                    response.end();
                    callback();
                });
            }
            else {
                //raise application error event
                self.emit('error', { context:context, error:err } , function () {
                    response.end();
                    callback();
                });
            }
        }
        else {
            context.finalize(function() {
                response.end();
                callback();
            });
        }
    });
}
/**
 * @private
 * @param {*} options
 */
function createRequestInternal(options) {
    const opt = options ? options : {};
    const request = new http.IncomingMessage();
    request.method = (opt.method) ? opt.method : 'GET';
    request.url = (opt.url) ? opt.url : '/';
    request.httpVersion = '1.1';
    request.headers = (opt.headers) ? opt.headers : {
        host: 'localhost',
        'user-agent': 'Mozilla/5.0 (X11; Linux i686; rv:10.0) Gecko/20100101 Firefox/22.0',
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'accept-language': 'en,en-US;q=0.5',
        'accept-encoding': 'gzip, deflate',
        connection: 'keep-alive',
        'cache-control': 'max-age=0' };
    if (opt.cookie)
        request.headers.cookie = opt.cookie;
    request.cookies = (opt.cookies) ? opt.cookies : {};
    request.session = (opt.session) ? opt.session : {};
    request.params = (opt.params) ? opt.params : {};
    request.query = (opt.query) ? opt.query : {};
    request.form = (opt.form) ? opt.form : {};
    request.body = (opt.body) ? opt.body : {};
    request.files = (opt.files) ? opt.files : {};
    return request;
}

/**
 * Creates a mock-up server response
 * @param {IncomingMessage} req
 * @returns {ServerResponse|*}
 * @private
 */
function createResponseInternal(req) {
    return new http.ServerResponse(req);
}

/**
 *
 * @param {HttpContext} context
 * @param {Error|*} err
 * @param {function(Error=)} callback
 * @private
 */
function onHtmlError(context, err, callback) {
    try {
        if (context == null) {
            return callback(err);
        }
        // get request and response
        const request = context.request;
        const response = context.response;
        // validate request
        if ((request == null) || (response == null)) {
            return callback(err);
        }
        //HTML custom errors
        let str;
        if (err instanceof HttpError) {
            str = ejs.render(DEFAULT_HTML_ERROR, {
                model:err,
                html: {
                    resolveUrl: context.resolveUrl.bind(context)
                }
            });
        }
        else {
            // convert error to http error
            const finalErr = new HttpError(500, null, err.message);
            finalErr.stack = err.stack;
            str = ejs.render(DEFAULT_HTML_ERROR, {
                model: finalErr,
                html: {
                    resolveUrl: context.resolveUrl.bind(context)
                }
            });
        }
        //write status header
        response.writeHead(err.statusCode || 500 , { "Content-Type": "text/html" });
        response.write(str);
        response.end();
        return callback();
    }
    catch (err) {
        //log process error
        TraceUtils.error(err);
        //and continue execution
        callback(err);
    }

}

/**
 * @private
 * @this HttpApplication
 * @param {HttpContext} context
 * @param {Error|*} err
 * @param {Function} callback
 */
function onError(context, err, callback) {
    callback = callback || function () { };
    try {

        if (err == null) {
            return callback();
        }
        // log request
        if (context.request) {
            TraceUtils.error(context.request.method + ' ' +
                ((context.user && context.user.name) || 'unknown') + ' ' +
                context.request.url);
        }
        //log error
        TraceUtils.error(err);
        //get response object
        const response = context.response;
        // if response is null exit
        if (response == null) {
            return callback();
        }
        // if response headers have been sent exit
        if (response._headerSent) {
            return callback();
        }
        if (context.format) {
            /**
             * try to find an error handler based on current request
             * @type Function
             */
            const errorHandler = this.errors[context.format];
            if (typeof errorHandler === 'function') {
                return errorHandler(context, err, function(err) {
                    if (err) {
                        TraceUtils.error('An error occurred while handling request error');
                        TraceUtils.error(err);
                    }
                    return callback();
                });
            }
        }

        onHtmlError(context, err, function(err) {
            if (err) {
                //send plain text
                response.writeHead(err.statusCode || 500, {"Content-Type": "text/plain"});
                //if error is an HTTP Exception
                if (err instanceof HttpError) {
                    response.write(err.statusCode + ' ' + err.message + "\n");
                }
                else {
                    //otherwise send status 500
                    response.write('500 ' + err.message + "\n");
                }
                //send extra data (on development)
                if (process.env.NODE_ENV === 'development') {
                    if (err.innerMessage) {
                        response.write(err.innerMessage + "\n");
                    }
                    if (err.stack) {
                        response.write(err.stack + "\n");
                    }
                }
            }
            return callback();
        });
    }
    catch (err) {
        TraceUtils.log(err);
        if (context.response) {
            context.response.writeHead(500, {"Content-Type": "text/plain"});
            context.response.write("500 Internal Server Error");
            return callback.bind(this)();
        }
    }
}

/**
 * @private
 * @type {string}
 */
const HTTP_SERVER_DEFAULT_BIND = '127.0.0.1';
/**
 * @private
 * @type {number}
 */
const HTTP_SERVER_DEFAULT_PORT = 3000;

/**
 * @this HttpApplication
 * @private
 * @param {Function=} callback
 * @param {ApplicationOptions|*} options
 */
function startInternal(options, callback) {
    const self = this;
    callback = callback || function() { };
    try {
        //validate options

        if (self.config === null)
            self.init();
        /**
         * @memberof process.env
         * @property {number} PORT
         * @property {string} IP
         * @property {string} NODE_ENV
         */
        const opts = {
            bind:(process.env.IP || HTTP_SERVER_DEFAULT_BIND),
            port:(process.env.PORT ? process.env.PORT: HTTP_SERVER_DEFAULT_PORT)
        };
        //extend options
        _.assign(opts, options);

        const server_ = http.createServer(function (request, response) {
            const context = self.createContext(request, response);
            //begin request processing
            self.processRequest(context, function (err) {
                if (err) {
                    //handle context error event
                    if (context.listeners('error').length > 0) {
                        return context.emit('error', { error:err }, function() {
                            return context.finalize(function() {
                                if (context.response) {
                                    context.response.end();
                                }
                            });
                        });
                    }
                    if (self.listeners('error').length === 0) {
                        onError.bind(self)(context, err, function () {
                            if (context == null) {
                                return;
                            }
                            return context.finalize(function() {
                                if (context.response) {
                                    context.response.end();
                                }
                            });
                        });
                    }
                    else {
                        //raise application error event
                        return self.emit('error', { context:context, error:err }, function() {
                            if (context == null) {
                                return;
                            }
                            context.finalize(function() {
                                if (context.response) {
                                    context.response.end();
                                }
                            });
                        });
                    }
                }
                else {
                    if (context == null) {
                        return;
                    }
                    return context.finalize(function() {
                        if (context.response) {
                            context.response.end();
                        }
                    });
                }
            });
        });
        /**
         * @name HttpApplication#getServer
         * @type {Function}
         * @returns {Server|*}
         */
        self.getServer = function() {
            return server_;
        };

        //start listening
        server_.listen(opts.port, opts.bind);
        TraceUtils.log('Web application is running at http://%s:%s/', opts.bind, opts.port);
        //do callback
        callback.call(self);
    } catch (err) {
        TraceUtils.error(err);
    }
}

/**
 * @param {HttpApplication} application
 * @returns {{html: Function, text: Function, json: Function, unauthorized: Function}}
 * @private
 */
function httpApplicationErrors(application) {
    const self = application;
    return {
        html: function(context, error, callback) {
            callback = callback || function () { };
            if (_.isNil(error)) { return callback(); }
            onHtmlError(context, error, function(err) {
                callback.call(self, err);
            });
        },
        text: function(context, error, callback) {
            callback = callback || function () { };
            if (_.isNil(error)) { return callback(); }
            /**
             * @type {ServerResponse}
             */
            const response = context.response;
            if (error) {
                //send plain text
                response.writeHead(error.statusCode || 500, {"Content-Type": "text/plain"});
                //if error is an HTTP Exception
                if (error instanceof HttpError) {
                    response.write(error.statusCode + ' ' + error.message + "\n");
                }
                else {
                    //otherwise send status 500
                    response.write('500 ' + error.message + "\n");
                }
                //send extra data (on development)
                if (process.env.NODE_ENV === 'development') {
                    if (!_.isEmpty(error.innerMessage)) {
                        response.write(error.innerMessage + "\n");
                    }
                    if (!_.isEmpty(error.stack)) {
                        response.write(error.stack + "\n");
                    }
                }
            }
            return callback.bind(self)();
        },
        json: function(context, error, callback) {
            callback = callback || function () { };
            if (_.isNil(error)) { return callback(); }
            context.request.headers = context.request.headers || { };
            if (/application\/json/g.test(context.request.headers.accept) || (context.format === 'json')) {
                let result;
                if (error instanceof HttpError) {
                    result = new HttpJsonResult(error);
                    result.responseStatus = error.statusCode;
                }
                else if (process.env.NODE_ENV === 'development') {
                    result = new HttpJsonResult(error);
                    result.responseStatus = error.statusCode || 500;
                }
                else {
                    result = new HttpJsonResult(new HttpServerError());
                    result.responseStatus = 500;
                }
                //execute redirect result
                return result.execute(context, function(err) {
                    return callback(err);
                });
            }
            //go to next error if any
            callback.bind(self)(error);
        },
        unauthorized: function(context, error, callback) {
            callback = callback || function () { };
            if (_.isNil(error)) { return callback(); }
            if (_.isNil(context)) {
                return callback.call(self);
            }
            if (error.statusCode !== 401) {
                //go to next error if any
                return callback.call(self, error);
            }
            context.request.headers = context.request.headers || { };
            if (/text\/html/g.test(context.request.headers.accept)) {
                if (self.config.settings) {
                    if (self.config.settings.auth) {
                        //get login page from configuration
                        const page = self.config.settings.auth.loginPage || '/login.html';
                        //prepare redirect result
                        const result = new HttpRedirectResult(page.concat('?returnUrl=', encodeURIComponent(context.request.url)));
                        //execute redirect result
                        result.execute(context, function(err) {
                            callback.call(self, err);
                        });
                        return;
                    }
                }
            }
            //go to next error if any
            callback.bind(self)(error);
        }
    }
}

export {
    HttpApplication,
    HttpContextProvider
};
