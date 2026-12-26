// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {HttpBadRequestError} from '@themost/common';
import raw from 'raw-body';
import {DOMParser} from '@xmldom/xmldom';
import contentTypeParser from 'content-type';

function isXmlContentType(request) {
    const {'content-type': contentTypeHeader} = request.headers;
    if (typeof contentTypeHeader !== 'string') {
        return false;
    }
    const contentType = contentTypeParser.parse(contentTypeHeader);
    if (contentType == null) {
        return false;
    }
    // check if request is read
    const read = ['GET', 'HEAD', 'OPTIONS', 'DELETE'].includes(request.method.toUpperCase());
    if (read) {
        return false;
    }
    return /(\+xml)|(\/xml)$/i.test(contentType.type);
}

/**
 * @class
 * @constructor
 * @implements BeginRequestHandler
 * @implements ValidateRequestHandler
 */
class XmlHandler {
    constructor() {
        //
    }

    /**
     * @param {HttpContext} context
     * @param {Function} callback
     */
    beginRequest(context, callback) {
        const {request} = context;
        if (isXmlContentType(request)) {
            const configurationOptions = context.application.configuration.getSourceAt('settings/xml');
            const options = Object.assign({
                limit: '1mb',
                encoding: 'utf8'
            }, configurationOptions);
            const {'content-length': length} = request.headers;
            if (length) {
                options.length = length;
            }
            return raw(request, options).then(function (str) {
                request.body = str;
                return callback();
            }).catch(function (err) {
                return callback(err);
            });
        }
        return callback();
    }

    /**
     * @param {HttpContext} context
     * @param {Function} callback
     */
    validateRequest(context, callback) {
        try {
            const {request} = context;
            if (request) {
                if (typeof request.body === 'string') {
                    const errors = [];
                    const parser = new DOMParser({
                        locator: {},
                        onError: function (level, msg) {
                            errors.push(msg);
                        }
                    });
                    // set request body to parsed xml document
                    const document = parser.parseFromString(request.body, 'application/xml');
                    if (errors.length > 0) {
                        const [error] = errors;
                        return callback(new HttpBadRequestError(error));
                    }
                    request.body = document;
                    return callback();
                }
            }
            return callback();
        } catch (err) {
            return callback(err);
        }

    }
}

/**
 * Creates a new instance of XmlHandler class
 * @returns {XmlHandler}
 */
function createInstance() {
    return new XmlHandler();
}

export {
    XmlHandler,
    createInstance
};
