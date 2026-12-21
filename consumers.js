// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved

class HttpConsumer {
    /**
     * @class
     * @param {Function} callable
     * @param {*=} params
     * @constructor
     */
    constructor(callable, params) {

        /**
         * IMPORTANT NOTE FOR HTTP CONSUMERS
         * (this an instance of HttpContext)
         var consumer = new HttpConsumer(function() {
                console.log(this.request.url)
             });
         */

        if (typeof callable !== 'function') {
            throw new TypeError('Consumer must be a function');
        }
        /**
         * @type {Function}
         */
        this.callable = callable;
        /**
         * Gets or sets the parameters associated with this consumer
         */
        this.params = params;
    }

    /**
     * @param {*} context
     * @param {...*} args
     */
    run(context, args) {
        return this.callable.apply(context, Array.prototype.slice.call(arguments));
    }
}

module.exports = {
    HttpConsumer
}