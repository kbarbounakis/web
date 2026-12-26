// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import { TraceUtils } from '@themost/common';
import {AuthStrategy} from './auth';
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
        try {
            const { 'authorization': authorizationHeader } = context.request?.headers;
            if (authorizationHeader == null) {
                return callback();
            }
            const authorizationArgs = BasicAuthHandler.parseBasicAuthorization(authorizationHeader);
            if (authorizationArgs == null) {
                return callback();
            }
            const authStrategy = context.application.getService(AuthStrategy);
            if (authStrategy == null) {
                return callback();
            }
            return authStrategy.login(context, authorizationArgs.userName, authorizationArgs.userPassword).then(function() {
                return callback();
            }).catch(function(err) {
                return callback(err);
            });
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
