// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import { TraceUtils } from '@themost/common';
import _ from 'lodash';
/**
 * @class
 * @constructor
 * @implements AuthenticateRequestHandler
 */
class BasicAuthHandler {
    constructor() {
        //
    }

    /**
     * @param {string|*} s
     * @returns {{userName:string, userPassword:string}|undefined}
     */
    static parseBasicAuthorization(s) {
        try {
            if (typeof s !== 'string')
                return;
            //get authorization type (basic)
            var re = /\s?(Basic)\s+(.*)\s?/ig;
            var match = re.exec(s.replace(/^\s+/g,''));
            if (match) {
                //get authorization token
                var token = match[2];
                //decode token
                var buffer = new Buffer(token, 'base64');
                //get args e.g. username:password
                var matched = /(.*):(.*)/ig.exec(buffer.toString());
                if (matched) {
                    return { userName:matched[1], userPassword:matched[2] };
                }
            }
        }
        catch(err) {
            TraceUtils.log(err);
        }
    }

    authenticateRequest(context, callback) {
        callback = callback || function() {};
        try {
            if (context.request && context.request.headers && context.request.headers.hasOwnProperty('authorization')) {
                /**
                 * @type {{userName: string, userPassword: string}|*}
                 */
                var authorizationArgs = BasicAuthHandler.parseBasicAuthorization(context.request.headers['authorization']);
                if (_.isNil(authorizationArgs)) {
                    return callback();
                }
                let authStrategy = context.getApplication().getAuthStrategy();
                return authStrategy.login(context, authorizationArgs.userName, authorizationArgs.userPassword).then(function() {
                    return callback();
                }).catch(function(err) {
                    return callback(err);
                });
            }
            return callback();
        }
        catch(err) {
            return callback(err);
        }
    }

    /**
     * Creates a new instance of BasicAuthHandler class
     * @returns {BasicAuthHandler}
     */
    static createInstance() {
        return new BasicAuthHandler();
    }
}

BasicAuthHandler.USERNAME_REGEXP = /^[a-zA-Z0-9.@_-]{1,255}$/;

/**
 * Creates a new instance of BasicAuthHandler class
 * @returns {BasicAuthHandler}
 */
function createInstance() {
    return new BasicAuthHandler();
}

export {
    BasicAuthHandler,
    createInstance
};
