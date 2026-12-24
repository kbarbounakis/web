// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {
    TraceUtils,
    RandomUtils,
    AbstractClassError,
    AbstractMethodError,
    HttpUnauthorizedError,
    HttpForbiddenError,
    LangUtils,
    Args
} from '@themost/common';
import { ApplicationService } from '@themost/common';
import Symbol from 'symbol';
import _ from 'lodash';
import moment from 'moment';
import crypto from 'crypto';
import Q from 'q';

var optionsProperty = Symbol('options');

/**
 * @class
 * @constructor
 * @implements AuthenticateRequestHandler
 * @implements PreExecuteResultHandler
 */
class AuthHandler {
    constructor() {
        //
    }

    /**
      * @param {IncomingMessage|ClientRequest} request
     * @returns {*}
     */
    static parseCookies(request) {
        var list = {},
            rc = request.headers.cookie;
        rc && rc.split(';').forEach(function( cookie ) {
            var parts = cookie.split('=');
            list[parts.shift().trim()] = unescape(parts.join('='));
        });
        return list;
    }

    /**
     * Authenticates an HTTP request and sets user or anonymous identity.
     * @param {HttpContext} context
     * @param {Function} callback
     */
    authenticateRequest(context, callback) {
        try {
            callback = callback || function() {};
            var cookies = {}, model = context.model('User');
            var config = context.getApplication().getConfiguration();
            var settings = config.settings ? (config.settings.auth || { }) : { } ;
            settings.name = settings.name || '.MAUTH';
            if (context && context.request)
                cookies = AuthHandler.parseCookies(context.request);
            if (cookies[settings.name]) {
                var str = null;
                try {
                    str =context.getApplication().getEncryptionStrategy().decrypt(cookies[settings.name]);
                }
                catch (err) {
                    TraceUtils.log(err);
                }
                //and continue
                var userName = null;
                if (str) {
                    var authCookie = JSON.parse(str);
                    //validate authentication cookie
                    if (authCookie.user)
                        userName = authCookie.user;
                }
                if (typeof model === 'undefined' || model === null) {
                    //no authentication provider is defined
                    context.user = { name: userName || 'anonymous', authenticationType:'Basic' };
                    return callback();
                }
                //search for user
                if (userName) {
                    //set user identity
                    context.user = model.convert({ name: userName, authenticationType:'Basic' });
                }
                else {
                    //an auth cookie was found but user data or user model does not exist
                    //set anonymous identity
                    context.user = model.convert(AuthHandler.ANONYMOUS_IDENTITY);
                }
                return callback();
            }
            else {
                //set anonymous identity
                if (model)
                    context.user = model.convert(AuthHandler.ANONYMOUS_IDENTITY);
                else
                    context.user = AuthHandler.ANONYMOUS_IDENTITY;
                //no auth cookie was found on request
                return callback();
            }
        }
        catch (err) {
            return callback(err);
        }
    }

    /**
     *
     * @param {PreExecuteResultArgs} args
     * @param {Function} callback
     */
    preExecuteResult(args, callback) {
        try {
            callback = callback || function() {};
            var context = args.context, model = context.model('User');
            if (typeof model === 'undefined' || model === null) {
                return callback();
            }
            var authenticationType = context.user.authenticationType;
            model.where('name').equal(context.user.name).expand('groups').silent().first(function(err, result) {
               if (err) { return callback(err); }
                if (result) {
                    //replace context.user with data object
                    context.user = model.convert(result);
                    context.user.authenticationType = authenticationType;
                    return callback();
                }
                else if (context.user.name!=='anonymous') {
                    model.where('name').equal('anonymous').expand('groups').silent().first(function(err, result) {
                        if (err) {
                            return callback(err);
                        }
                        if (result) {
                            context.user = model.convert(result);
                            context.user.authenticationType = authenticationType;
                        }
                        return callback();
                    });
                }
                else {
                    //do nothing
                    return callback();
                }
            });
        }
        catch (err) {
            callback(err);
        }
    }

    /**
     * Creates a new instance of AuthHandler class
     * @returns {AuthHandler}
     */
    static createInstance() {
       return new AuthHandler();
    }
}

AuthHandler.ANONYMOUS_IDENTITY = { name: 'anonymous', authenticationType:'None' };

class AuthStrategy extends ApplicationService {
    constructor(app) {
        super(app);
        if (new.target === AuthStrategy) {
            throw new AbstractClassError();
        }
    }

    // noinspection JSUnusedLocalSymbols,JSUnusedGlobalSymbols
    /**
     * Sets the authentication cookie for the given context
     * @param {HttpContext} thisContext
     * @param {string} userName
     * @param {*} options
     * @abstract
     */
    // eslint-disable-next-line no-unused-vars
    setAuthCookie(thisContext, userName, options) {
        throw new AbstractMethodError();
    }

    // noinspection JSUnusedLocalSymbols,JSUnusedGlobalSymbols
    /**
     * Gets the authentication cookie of the given context
     * @param {HttpContext} thisContext
     * @returns {*}
     * @abstract
     */
    // eslint-disable-next-line no-unused-vars
    getAuthCookie(thisContext) {
        throw new AbstractMethodError();
    }

    // noinspection JSUnusedGlobalSymbols,JSUnusedLocalSymbols
    /**
     * Validates the specified credentials and authorizes the given context by setting the authorization cookie
     * @param {HttpContext} thisContext - The current context
     * @param userName - A string which represents the user name
     * @param userPassword - A string which represents the user password
     * @returns {Promise}
     * @abstract
     */
    // eslint-disable-next-line no-unused-vars
    login(thisContext, userName, userPassword) {
        throw new AbstractMethodError();
    }

    // noinspection JSUnusedGlobalSymbols
    // noinspection JSUnusedLocalSymbols,JSUnusedGlobalSymbols
    /**
     * Removes any authorization assigned to the given context
     * @param {HttpContext} thisContext
     * @returns {Promise}
     * @abstract
     */
    // eslint-disable-next-line no-unused-vars
    logout(thisContext) {
        throw new AbstractMethodError();
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Gets the unattended execution account
     * @returns {string}
     * @abstract
     */
    getUnattendedExecutionAccount() {
        throw new AbstractMethodError();
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Gets the options of this authentication strategy
     * @abstract
     * @returns {*}
     */
    getOptions() {
        throw new AbstractMethodError();
    }
}

/**
 * @class
 * @constructor
 * @augments AuthStrategy
 * @param {import('@themost/common').ApplicationBase} app
 */
class DefaultAuthStrategy extends AuthStrategy {
    constructor(app) {
        super(app);
        //get cookie name (from configuration)
        this[optionsProperty] = {
            "name":".MAUTH",
            "slidingExpiration": false,
            "expirationTimeout":420,
            "unattendedExecutionAccount":RandomUtils.randomChars(16)
        };
        //get keys
        var keys = _.keys(this[optionsProperty]);
        //pick authSetting based on the given keys
        var authSettings = _.pick(app.getConfiguration().settings.auth, keys);
        //and assign properties to default
        _.assign(this[optionsProperty], authSettings);
    }

    /**
     * Gets the options of this authentication strategy
     * @abstract
     * @returns {*}
     */
    getOptions() {
        return this[optionsProperty];
    }

    /**
     * Sets the authentication cookie for the given context
     * @param {HttpContext} thisContext - The current HTTP context
     * @param {string} userName - The username to authorize
     * @param {*=} options - Any other option we need to include in authorization cookie
     */
    setAuthCookie(thisContext, userName, options) {
        var defaultOptions = { user:userName, dateCreated:new Date()};
        var value;
        var expires;
        if (_.isObject(options)) {
            value = JSON.stringify(_.assign(options, defaultOptions));
            if (_.isDate(options['expires'])) {
                expires = options['expires'].toUTCString();
            }
        }
        else {
            value = JSON.stringify(defaultOptions);
        }
        //set default expiration as it has been defined in application configuration
        if (_.isNil(expires) && _.isNumber(this.getOptions().expirationTimeout)) {
            var expirationTimeout = LangUtils.parseInt(this.getOptions().expirationTimeout);
            if (expirationTimeout>0) {
                expires = moment(new Date()).add(expirationTimeout,'minutes').toDate().toUTCString();
            }
        }
        var str = this[optionsProperty].name.concat('=', this.getApplication().getEncryptionStrategy().encrypt(value)) + ';path=/';
        if (typeof expires === 'string') {
            str +=';expires=' + expires;
        }
        thisContext.response.setHeader('Set-Cookie',str);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Validates the specified credentials and authorizes the given context by setting the authorization cookie
     * @param thisContext - The current context
     * @param userName - A string which represents the user name
     * @param userPassword - A string which represents the user password
     * @returns {Promise|*}
     */
    login(thisContext, userName, userPassword) {
        var self = this;
        return Q.nfbind(function(context, userName, password, callback) {
            try {
                context.model('user').where('name').equal(userName).select('id','enabled').silent().first(function(err, result) {
                    if (err) {
                        return callback(new Error('Login failed due to server error. Please try again or contact your system administrator.'));
                    }
                    if (_.isNil(result)) {
                        return callback(new HttpUnauthorizedError('Unknown username. Please try again.'));
                    }
                    if (!result.enabled) {
                        return callback(new HttpForbiddenError('The account is disabled. Please contact your system administrator.'));
                    }
                    //user was found
                    var model = context.model('UserCredential');
                    if (typeof model === 'undefined' || model === null) {
                        TraceUtils.log('UserCredential model is missing.');
                        return callback(new Error('Login failed due to server error.'));
                    }
                    model.where('id').equal(result.id).prepare()
                        .and('userPassword').equal('{clear}'.concat(userPassword))
                        .or('userPassword').equal('{md5}'.concat(crypto.createHash('md5').update(userPassword).digest('hex')))
                        .or('userPassword').equal('{sha1}'.concat(crypto.createHash('sha1').update(userPassword).digest('hex')))
                        .silent().count().then(function(count) {
                        if (count===1) {
                            //set cookie
                            self.setAuthCookie(context, userName);
                            context.user = { name: userName, authenticationType:'Basic' };
                            return callback(null, true);
                        }
                        return callback(new HttpUnauthorizedError('Unknown username or bad password.'));
                    }).catch(function(err) {
                        TraceUtils.log(err);
                        return callback(new Error('Login failed due to server error. Please try again or contact your system administrator.'));
                    });
                });
            }
            catch (err) {
                TraceUtils.log(err);
                return callback(new Error('Login failed due to internal server error.'));
            }

        })(thisContext, userName, userPassword);

    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Removes any authorization assigned to the given context
     * @param thisContext
     * @returns {Promise|*}
     */
    logout(thisContext) {
        var self = this;
        return Q.nfbind(function(callback) {
            //set auth cookie
            self.setAuthCookie(thisContext,'anonymous');
            return callback();
        })();
    }

    // JSUnusedGlobalSymbols
    // noinspection JSUnusedGlobalSymbols
    /**
     * Gets the authentication cookie of the given context
     * @param {HttpContext} thisContext
     * @returns {*}
     */
    getAuthCookie(thisContext) {
        var name = this.getOptions().name;
        var cookie = thisContext.getCookie(name);
        if (cookie) {
            return this.getApplication().getEncryptionStrategy().decrypt(cookie);
        }
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Gets the unattended execution account
     * @returns {string}
     */
    getUnattendedExecutionAccount() {
        return this[optionsProperty].unattendedExecutionAccount;
    }
}

/**
 * @abstract
 * @class
 * @constructor
 * @augments ApplicationService
 * @param {import('@themost/common').ApplicationBase} app
 */
class EncryptionStrategy extends ApplicationService {
    constructor(app) {
        super(app);
        if (new.target === EncryptionStrategy) {
            throw new AbstractClassError();
        }
    }

    // noinspection JSUnusedLocalSymbols,JSUnusedGlobalSymbols
    /**
     * Encrypts the given data
     * @abstract
     * @param {*} data
     * @returns {*}
     * */
    // eslint-disable-next-line no-unused-vars
    encrypt(data) {
        throw new AbstractMethodError();
    }

    // noinspection JSUnusedLocalSymbols,JSUnusedGlobalSymbols
    /**
     * @abstract
     * Decrypts the given data
     * @param {string} data
     * @returns {*}
     * */
    // eslint-disable-next-line no-unused-vars
    decrypt(data) {
        throw new AbstractMethodError();
    }
}

var cryptoProperty = Symbol('crypto');

/**
 * @class
 * @constructor
 * @augments ApplicationService
 * @param {import('@themost/common').ApplicationBase} app
 */
class DefaultEncryptionStrategy extends EncryptionStrategy {
    constructor(app) {
        super(app);
        this[cryptoProperty] = { };
        _.assign(this[cryptoProperty], app.getConfiguration().settings.crypto);
    }

    /**
     * @returns {*}
     */
    getOptions() {
        return this[cryptoProperty];
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Encrypts the given data
     * @param {*} data
     * @returns {*}
     * */
    encrypt(data) {
        if (_.isNil(data)) {
            return;
        }
        Args.check(this.getApplication().hasService(EncryptionStrategy),'Encryption strategy is missing');
        var options = this.getOptions();
        //validate settings
        Args.check(!_.isNil(options.algorithm), 'Data encryption algorithm is missing. The operation cannot be completed');
        Args.check(!_.isNil(options.key), 'Data encryption key is missing. The operation cannot be completed');
        //encrypt
        var cipher = crypto.createCipher(options.algorithm, options.key);
        return cipher.update(data, 'utf8', 'hex') + cipher.final('hex');
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Decrypts the given data
     * @param {string} data
     * @returns {*}
     * */
    decrypt(data) {
        if (_.isNil(data))
            return;
        Args.check(this.getApplication().hasService(EncryptionStrategy),'Encryption strategy is missing');
        //validate settings
        var options = this.getOptions();
        //validate settings
        Args.check(!_.isNil(options.algorithm), 'Data encryption algorithm is missing. The operation cannot be completed');
        Args.check(!_.isNil(options.key), 'Data encryption key is missing. The operation cannot be completed');
        //decrypt
        var decipher = crypto.createDecipher(options.algorithm, options.key);
        return decipher.update(data, 'hex', 'utf8') + decipher.final('utf8');
    }
}

/**
 * Creates a new instance of AuthHandler class
 * @returns {AuthHandler}
 */
function createInstance() {
    return new AuthHandler();
}

export {
    AuthHandler,
    AuthStrategy,
    DefaultAuthStrategy,
    EncryptionStrategy,
    DefaultEncryptionStrategy,
    createInstance
};
