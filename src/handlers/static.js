// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {HttpNotFoundError, HttpServerError, HttpForbiddenError, TraceUtils} from '@themost/common';
import fs from 'fs';
import url from 'url';
import path from 'path';
import crypto from 'crypto';
import _ from 'lodash';

/**
 * Static File Handler
 * @class
 * @implements ValidateRequestHandler
 * @implements MapRequestHandler
 * @implements ProcessRequestHandler
 * @param {string} rootDir
 * @constructor
 */
class StaticHandler {
    constructor(rootDir) {
        this.rootDir = rootDir;
    }

    validateRequest(context, callback) {
        try {
            if (typeof this.rootDir !== 'string' || _.isEmpty(this.rootDir)) {
                return callback();
            }
            if (context == null || context.request == null || typeof context.request.url !== 'string') {
                return callback();
            }
            //get requested pathname (decode it so that encoded traversal sequences e.g. %2e%2e are also caught)
            const uri = url.parse(context.request.url, false);
            let pathname = uri.pathname;
            try {
                pathname = decodeURIComponent(pathname);
            } catch (err) {
                // leave pathname as is if it cannot be decoded (e.g. malformed percent-encoding)
            }
            //resolve the requested path against rootDir and validate that it does not escape it e.g. by using '../..'
            const rootDir = path.resolve(this.rootDir) + path.sep;
            const requestedPath = path.resolve(path.join(this.rootDir, pathname)) + path.sep;
            if (requestedPath.indexOf(rootDir) !== 0) {
                return callback(new HttpForbiddenError('The requested resource is outside of the allowed static content directory.'));
            }
            return callback();
        } catch (err) {
            return callback(err);
        }
    }

    /*
     * Maps the current request handler with the underlying HTTP request.
     * */
    mapRequest(context, callback) {
        try {
            if (typeof this.rootDir !== 'string') {
                return callback();
            }
            if (_.isEmpty(this.rootDir)) {
                return callback();
            }
            //only GET, HEAD and OPTIONS requests may be mapped to a static file
            const method = context.request && context.request.method;
            if (typeof method !== 'string' || ['GET', 'HEAD', 'OPTIONS'].indexOf(method.toUpperCase()) < 0) {
                return callback();
            }
            //get file path
            const uri = url.parse(context.request.url, false);
            const filePath = path.join(this.rootDir, uri.pathname);
            fs.stat(filePath, function (err, stats) {
                if (err) {
                    //file does not exist, let other handlers process the request
                    if (err.code === 'ENOENT') {
                        return callback(null);
                    }
                    return callback(err);
                }
                //if file exists
                if (stats && stats.isFile()) {
                    //set request current handler
                    context.request.currentHandler = new StaticHandler();
                    //set current execution path
                    context.request.currentExecutionPath = filePath;
                    //set file stats
                    context.request.currentExecutionFileStats = stats;
                }
                callback(null);
            });
        } catch (e) {
            callback(e);
        }
    }

    /**
     *
     * @param {HttpContext} context
     * @param {string} executionPath
     * @param {Function} callback
     */
    unmodifiedRequest(context, executionPath, callback) {
        try {
            const requestETag = context.request.headers['if-none-match'];
            if (typeof requestETag === 'undefined' || requestETag === null) {
                callback(null, false);
                return;
            }
            fs.stat(executionPath, function (err, stats) {
                try {
                    if (err) {
                        if (err.code === 'ENOENT') {
                            return callback(null, false);
                        }
                        return callback(err);
                    }
                    if (!stats.isFile()) {
                        callback(null, false);
                    } else {
                        //validate if-none-match
                        const md5 = crypto.createHash('md5');
                        md5.update(stats.mtime.toString());
                        const responseETag = md5.digest('base64');
                        return callback(null, (requestETag === responseETag));
                    }
                } catch (err) {
                    TraceUtils.error(err);
                    callback(null, false);
                }
            });
        } catch (err) {
            TraceUtils.error(err);
            callback(null, false);
        }
    }

    /**
     * @param {HttpContext} context
     * @param {Function} callback
     */
    processRequest(context, callback) {
        callback = callback || function () {
        };
        try {
            if (context.is('OPTIONS')) {
                //do nothing
                return callback();
            }
            //get current execution path and validate once again file presence and MIME type
            const stats = context.request.currentExecutionFileStats;
            if (typeof stats === 'undefined' || stats === null) {
                callback(new HttpServerError('Invalid request handler.'));
                return;
            }
            if (!stats.isFile()) {
                return callback(new HttpNotFoundError());
            } else {
                //get if-none-match header
                const requestETag = context.request.headers['if-none-match'];
                //generate responseETag
                const md5 = crypto.createHash('md5');
                md5.update(stats.mtime.toString());
                const responseETag = md5.digest('base64');
                if (requestETag)
                    if (requestETag === responseETag) {
                        context.response.writeHead(304, {});
                        context.response.end();
                        return callback();
                    }
                //get file extension
                const extensionName = path.extname(context.request.currentExecutionPath);
                //get MIME collection
                const mimes = context.getApplication().getConfiguration().mimes;
                let contentType = null, contentEncoding = null;
                //find MIME type by extension
                const mime = mimes.filter(function (x) {
                    return x.extension === extensionName;
                })[0];
                if (mime) {
                    contentType = mime.type;
                    if (mime.encoding)
                        contentEncoding = mime.encoding;
                }
                //throw exception (MIME not found or access denied)
                if (contentType === null) {
                    callback(new HttpForbiddenError())
                } else {
                    //create stream
                    const source = fs.createReadStream(context.request.currentExecutionPath);
                    //write headers
                    context.response.writeHead(200, {
                        'Content-Type': contentType + (contentEncoding ? ';charset=' + contentEncoding : ''),
                        'ETag': responseETag
                    });
                    // response file
                    source.pipe(context.response);
                    // handle end
                    source.on('end', function () {
                        callback();
                    });
                    source.on('close', function () {
                        return callback();
                    });
                    // handle error
                    source.on('error', function (err) {
                        callback(err);
                    });
                }
            }
        } catch (e) {
            callback(e);
        }
    }
}

/**
 * Creates a new instance of StaticHandler class
 * @returns {StaticHandler}
 */
function createInstance() {
    return new StaticHandler();
}

export {
    StaticHandler,
    createInstance
};
