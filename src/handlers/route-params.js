// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
/**
 * Extends context parameters by adding the default context params that are defined on the current route, if any
 * @class
 * @constructor
 * @implements MapRequestHandler
 */
class RouteParamsHandler {
    constructor() {
        //
    }

    mapRequest(context, callback) {
        try {
            if (context.request == null) {
                return callback();
            }
            else if (context.request.route == null) {
                return callback();
            }
            const {route} = context.request;
            //extend params
            context.params = context.params || {};
            if (route && typeof route.params === 'object' && route.params != null) {
                const keys = Object.keys(route.params);
                keys.forEach(function(key) {
                    if (Object.prototype.hasOwnProperty.call(context.params, key)) {
                        Object.assign(context.params, {
                            [key]: route.params[key]
                        });
                    }
                });
            }
            return callback();
        } catch (err) {
            return callback(err);
        }
    }
}

/**
 * Creates a new instance of RouteParamsHandler class
 * @returns {RouteParamsHandler}
 */
function createInstance() {
    return new RouteParamsHandler();
}

export {
    RouteParamsHandler,
    createInstance
};
