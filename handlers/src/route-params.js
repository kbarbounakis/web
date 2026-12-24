// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import _ from 'lodash';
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
        if (_.isNil(context.request)) {
            return callback();
        }
        else if (_.isNil(context.request.route)) {
            return callback();
        }
        else {
            var route=context.request.route;
            //extend params
            context.params = context.params || {};
            if (typeof route.params === 'object' && route.params!==null) {
                var keys = Object.keys(route.params);
                keys.forEach(function(key) { context.params[key] = route.params[key] });
            }
            return callback();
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
    RouteParamsHandler as RouteParams,
    createInstance
};
