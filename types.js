// MOST Web Framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
const {
    Args,
    SequentialEventEmitter,
    AbstractMethodError,
    AbstractClassError,
    ApplicationService
} = require('@themost/common');

const applicationProperty = Symbol('application');
const contextProperty = Symbol('context');

/**
 * @abstract
 * @augments ApplicationService
 */
class HttpApplicationService extends ApplicationService {
    /**
     * @param {import('./app').HttpApplication} app
     */
    constructor(app) {
        Args.notNull(app, 'HTTP Application');
        super(app);
        if (new.target === HttpApplicationService) {
            throw new AbstractClassError();
        }
        this[applicationProperty] = app;
    }

    /**
     * @returns {import('./app').HttpApplication}
     */
    getApplication() {
        return this[applicationProperty];
    }
}

/**
 * Abstract view engine class
 * @abstract
 * @augments SequentialEventEmitter
 */
class HttpViewEngine extends SequentialEventEmitter {
    /**
     * @param {HttpContext} context
     */
    constructor(context) {
        super();
        if (new.target === HttpViewEngine) {
            throw new AbstractClassError();
        }
        this[contextProperty] = context;
    }

    /**
     * Gets or sets an instance of HttpContext that represents the current HTTP context.
     * @type {HttpContext}
     */
    get context() {
        return this[contextProperty];
    }

    set context(value) {
        this[contextProperty] = value;
    }

    /**
     * @returns {HttpContext}
     */
    getContext() {
        return this.context;
    }

    /**
     * @abstract
     * @description Renders the specified view with the options provided
     * @param {string} _file
     * @param {*} _data
     * @param {Function} _callback
     */
    // eslint-disable-next-line no-unused-vars
    render(_file, _data, _callback) {
        throw new AbstractMethodError();
    }
}

/**
 * @abstract
 */
class BeginRequestHandler {
    constructor() {
        if (new.target === BeginRequestHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs as the first event in the HTTP execution
     * @param {HttpContext} context
     * @param {Function} callback
     */
    beginRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * @abstract
 */
class ValidateRequestHandler {
    constructor() {
        if (new.target === ValidateRequestHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs when a handler is going to validate current HTTP request.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    validateRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * @abstract
 */
class AuthenticateRequestHandler {
    constructor() {
        if (new.target === AuthenticateRequestHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs when a handler is going to set current user identity.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    authenticateRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * @abstract
 */
class AuthorizeRequestHandler {
    constructor() {
        if (new.target === AuthorizeRequestHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs when a handler has verified user authorization.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    authorizeRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * @abstract
 */
class MapRequestHandler {
    constructor() {
        if (new.target === MapRequestHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs when the handler is selected to respond to the request.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    mapRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * @abstract
 */
class PostMapRequestHandler {
    constructor() {
        if (new.target === PostMapRequestHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs when application has mapped the current request to the appropriate handler.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    postMapRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * @abstract
 */
class ProcessRequestHandler {
    constructor() {
        if (new.target === ProcessRequestHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs when application starts processing current HTTP request.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    processRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * @abstract
 */
class PreExecuteResultHandler {
    constructor() {
        if (new.target === PreExecuteResultHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs when application starts executing an HTTP Result.
     * @param {*} args
     * @param {Function} callback
     */
    preExecuteResult(args, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * @abstract
 */
class PostExecuteResultHandler {
    constructor() {
        if (new.target === PostExecuteResultHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs when application was successfully executes an HTTP Result.
     * @param {*} args
     * @param {Function} callback
     */
    postExecuteResult(args, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * @abstract
 */
class EndRequestHandler {
    constructor() {
        if (new.target === EndRequestHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs as the last event in the HTTP execution
     * @param {HttpContext} context
     * @param {Function} callback
     */
    endRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * An abstract class that represents an HTTP Handler
 * @abstract
 */
class HttpHandler {
    constructor() {
        if (new.target === HttpHandler) {
            throw new AbstractClassError();
        }
    }

    /**
     * Occurs as the first event in the HTTP execution
     * @param {HttpContext} context
     * @param {Function} callback
     */
    beginRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }

    /**
     * Occurs when a handler is going to validate current HTTP request.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    validateRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }

    /**
     * Occurs when a handler is going to set current user identity.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    authenticateRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }

    /**
     * Occurs when a handler has verified user authorization.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    authorizeRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }

    /**
     * Occurs when the handler is selected to respond to the request.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    mapRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }

    /**
     * Occurs when application has mapped the current request to the appropriate handler.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    postMapRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }

    /**
     * Occurs when application starts processing current HTTP request.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    processRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }

    /**
     * Occurs when application starts executing an HTTP Result.
     * @param {*} args
     * @param {Function} callback
     */
    preExecuteResult(args, callback) {
        callback = callback || function () { };
        return callback();
    }

    /**
     * Occurs when application was successfully executes an HTTP Result.
     * @param {*} args
     * @param {Function} callback
     */
    postExecuteResult(args, callback) {
        callback = callback || function () { };
        return callback();
    }

    /**
     * Occurs as the last event in the HTTP execution
     * @param {HttpContext} context
     * @param {Function} callback
     */
    endRequest(context, callback) {
        callback = callback || function () { };
        return callback();
    }
}

/**
 * Gets an array of strings which represent the collection of events of an HttpHandler instance
 * @type {Array<string>}
 */
HttpHandler.Events = [
    'beginRequest',
    'validateRequest',
    'authenticateRequest',
    'authorizeRequest',
    'mapRequest',
    'postMapRequest',
    'preExecuteResult',
    'postExecuteResult',
    'endRequest'
];

module.exports = {
    HttpApplicationService,
    HttpViewEngine,
    BeginRequestHandler,
    ValidateRequestHandler,
    AuthenticateRequestHandler,
    AuthorizeRequestHandler,
    MapRequestHandler,
    PostMapRequestHandler,
    ProcessRequestHandler,
    PreExecuteResultHandler,
    PostExecuteResultHandler,
    EndRequestHandler,
    HttpHandler
};
