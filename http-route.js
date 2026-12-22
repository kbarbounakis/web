// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
const pluralize = require('pluralize');

/**
 * HttpRoute class provides routing functionality to HTTP requests
 */
class HttpRoute {
    /**
     * @param {string|*=} route - A formatted string or an object which represents an HTTP route response url (e.g. /pages/:name.html, /user/edit.html).
     */
    constructor(route) {
        if (typeof route === 'string') {
            this.route = { url:route };
        }
        else if (typeof route === 'object') {
            this.route = route;
        }
        this.routeData = { };

        this.patterns = {
            int:function() {
                return "^[1-9]([0-9]*)$";
            },
            boolean:function() {
                return "^true|false$"
            },
            decimal:function() {
                return "^[+-]?[0-9]*\\.?[0-9]*$";
            },
            float:function() {
                return "^[+-]?[0-9]*\\.?[0-9]*$";
            },
            guid:function() {
                return "^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$";
            },
            plural: function() {
                return "^[a-zA-Z]+$";
            },
            string: function() {
                return "^'(.*)'$"
            },
            date:function() {
                return "^(datetime)?'\\d{4}-([0]\\d|1[0-2])-([0-2]\\d|3[01])(?:[T ](\\d+):(\\d+)(?::(\\d+)(?:\\.(\\d+))?)?)?(?:Z(-?\\d*))?([+-](\\d+):(\\d+))?'$";
            },
        };

        this.parsers = {
            int:function(v) {
                return parseInt(v);
            },
            boolean:function(v) {
                return (/^true$/ig.test(v));
            },
            decimal:function(v) {
                return parseFloat(v);
            },
            float:function(v) {
                return parseFloat(v);
            },
            plural:function(v) {
                return pluralize.singular(v);
            },
            string:function(v) {
                return v.replace(/^'/,'').replace(/'$/,'');
            },
            date:function(v) {
                return new Date(Date.parse(v.replace(/^(datetime)?'/,'').replace(/'$/,'')));
            }
        };
    }

    /**
     * @param {string} urlToMatch
     * @return {boolean}
     */
    isMatch(urlToMatch) {
        if (typeof this.route === 'undefined' || this.route == null) {
            throw new Error("Route may not be null");
        }
        this.routeData = this.routeData || { };
        if (typeof urlToMatch !== 'string')
            return false;
        if (urlToMatch.length === 0)
            return false;
        let str1 = urlToMatch, patternMatch, parser;
        const k = urlToMatch.indexOf('?');
        if (k >= 0)
            str1 = urlToMatch.substr(0, k);
        const re = /({([\w[\]]+)(?::\s*((?:[^{}\\]+|\\.|{(?:[^{}\\]+|\\.)*})+))?})|((:)([\w[\]]+))/ig;
        let match = re.exec(this.route.url);
        const params = [];
        while(match) {
            if (typeof match[2] === 'undefined') {
                //parameter with colon (e.g. :id)
                params.push({
                    name: match[6]
                });
            }
            else if (typeof match[3] !== 'undefined') {
                //common expressions
                patternMatch = match[3];
                parser = null;
                if (typeof this.patterns[match[3]] === 'function') {
                    patternMatch = this.patterns[match[3]]();
                    if (typeof this.parsers[match[3]] === 'function') {
                        parser = this.parsers[match[3]];
                    }
                }
                params.push({
                    name: match[2],
                    pattern: new RegExp(patternMatch, "ig"),
                    parser: parser
                });
            }
            else {
                params.push({
                    name: match[2]
                });
            }
            match = re.exec(this.route.url);
        }
        const str = this.route.url.replace(re, "([\\$_\\-.:',+=%0-9\\w-]+)");
        const matcher = new RegExp("^" + str + "$", "ig");
        match = matcher.exec(str1);
        if (typeof match === 'undefined' || match === null) {
            return false;
        }
        let decodedMatch;
        for (let i = 0; i < params.length; i++) {
            const param = params[i];
            if (typeof param.pattern !== 'undefined') {
                if (!param.pattern.test(match[i+1])) {
                    return false;
                }
            }
            decodedMatch = decodeURIComponent(match[i+1]);
            if (typeof param.parser === 'function') {
                param.value = param.parser((match[i+1] !== decodedMatch) ? decodedMatch : match[i+1]);
            }
            else {
                param.value = (match[i+1] !== decodedMatch) ? decodedMatch : match[i+1];
            }
        }
        params.forEach((x) => {
            this.routeData[x.name] = x.value;
        });
        if (Object.prototype.hasOwnProperty.call(this.route, "controller")) {
            this.routeData["controller"] = this.route["controller"];
        }
        if (Object.prototype.hasOwnProperty.call(this.route, "action")) {
            this.routeData["action"] = this.route["action"];
        }
        return true;
    }
}

/**
 * Creates a new instance of HttpRoute class
 * @param {string|*=} route
 * @returns {HttpRoute}
 */
function createInstance(route) {
    return new HttpRoute(route);
}

module.exports = {
    HttpRoute,
    createInstance
}
