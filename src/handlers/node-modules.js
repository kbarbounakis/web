// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import { StaticHandler } from './static';
import fs from 'fs';
import url from 'url';
import path from 'path';

/**
 * @class
 * @constructor
 * @augments StaticHandler
 */
class NodeModulesHandler extends StaticHandler {
    constructor() {
        super();
    }

    mapRequest(context, callback) {
        callback = callback || function() {};
        try {
            //get file path
            var uri = url.parse(context.request.url);
            if (!/^\/node_modules\//i.test(uri.pathname)) {
                return callback();
            }
            var p = path.join(process.cwd(), uri.pathname);
            fs.stat(p, function(err, stats) {
                if (err) {
                    //requested file does not exists
                    if (err.code === "ENOENT") { return callback(); }
                    return callback(err);
                }
                else {
                    //if file exists
                    if (stats && stats.isFile()) {
                        //set request current handler
                        context.request.currentHandler = new NodeModulesHandler();
                        //set current execution path
                        context.request.currentExecutionPath = p;
                        //set file stats
                        context.request.currentExecutionFileStats = stats;
                    }
                    callback(null);
                }
            });
        } catch (e) {
            callback(e);
        }
    }
}

/**
 * Creates a new instance of NodeModulesHandler class
 * @returns {NodeModulesHandler}
 */
function createInstance() {
    return new NodeModulesHandler();
}

export {
    NodeModulesHandler,
    createInstance
};
