// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import { HttpBadRequestError } from '@themost/common';
import raw from 'raw-body';
import { DOMParser } from '@xmldom/xmldom';
import contentTypeParser from 'content-type';
import _ from 'lodash';

function hasXmlContent(request) {
    if (typeof request.headers['content-type'] !== 'string') {
        return false;
    }
    var contentType = contentTypeParser.parse(request.headers['content-type']);
    if (typeof contentType === 'undefined' || contentType === null) {
        return false;
    }
    return /(\+xml)|(\/xml)$/i.test(contentType.type) && (request.method !== 'GET');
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
        var request = context.request;
        if (hasXmlContent(request)) {
            var configurationOptions = context.getApplication().getConfiguration().getSourceAt('settings/xml');
            var options = _.assign({
                limit: '1mb',
                encoding: 'utf8'
            }, configurationOptions);
            var len = request.headers['content-length'];
            if (len) {
                options.length = len;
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
        var request = context.request;
        if (hasXmlContent(request)) {
            //validate xml
            if (typeof request.body === 'string') {
    // eslint-disable-next-line no-unused-vars
                var doc;
                var parser;
                var errors = [];
                try {
                    parser = new DOMParser({
                        locator:{

                        },
                        onError:function(level, msg){
                            errors.push(msg);
                        }
                    });
                    doc = parser.parseFromString(request.body, 'application/xml');
                    if (errors.length>0) {
                        return callback(new HttpBadRequestError(errors[0]));
                    }
                }
                catch (err) {
                    return callback(err);
                }
                return callback();
            }
        }
        return callback();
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
