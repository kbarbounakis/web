// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import cors from 'cors';

/**
 * @class
 * @constructor
 * @implements PostMapRequestHandler
 */
class CorsHandler {
    constructor() {
        this.handler = cors();
    }

    /**
     * @param {HttpContext} context
     * @param {Function} callback
     */
    postMapRequest(context, callback) {
        const { request, response } = context;
        void this.handler(request, response, function(err) {
            if (err) {
                return callback(err);
            }
            return callback();
        });
    }

    static createInstance() {
        return new CorsHandler();
    }
}

/**
 * Creates a new instance of CorsHandler class
 * @returns {CorsHandler}
 */
function createInstance() {
    return new CorsHandler();
}

export {
    CorsHandler,
    createInstance
};
