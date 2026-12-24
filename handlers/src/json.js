// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import bodyParser from 'body-parser';
import { UnknownValue } from './post';
import _ from 'lodash';

var jsonParser;

function reviveDates(key, value){
    if (typeof value === "string" && UnknownValue.DateTimeRegex.test(value) ) {
        return new Date(value);
    }
    return value;
}
/**
 * @class
 * @constructor
 * @implements BeginRequestHandler
 */
class JsonHandler {
    constructor() {
        //
    }

    beginRequest(context, callback) {
        var request = context.request, response = context.response;
        request.headers = request.headers || {};
        var contentType = request.headers['content-type'];
        if (/^application\/json/i.test(contentType)) {
            //change: 15-Feb 2016
            //description get json body limit from application configuration (settings#json.limit)
            if (typeof jsonParser === 'undefined') {
                //get application settings
                var settings = context.getApplication().getConfiguration().settings;
                //ensure json settings (the default limit is 100kb)
                settings.json = settings.json || { limit:102400 };
                //get json parser
                jsonParser = bodyParser.json(_.assign(settings.json, {
                    reviver:reviveDates
                }));
            }
            //parse request data
            jsonParser(request, response , function(err) {
                if (err) {
                    callback(err);
                }
                else {
                    try {
                        if (request.body) {
                           //try parse
                            if (request.body instanceof Buffer) {
                                context.params.data = JSON.parse(request.body);
                            }
                            else if (typeof request.body === 'object') {
                                context.params.data = request.body;
                            }
                           callback();
                        }
                    }
                    catch(e) {
                        callback(e);
                    }

                }
            });
        }
        else {
            callback();
        }
    }
}

/**
 * Creates a new instance of JsonHandler class
 * @returns {JsonHandler}
 */
function createInstance() {
    return new JsonHandler();
}

export {
    JsonHandler,
    createInstance
};
