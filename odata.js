// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
const _ = require('lodash');
const { HttpResult } = require('./mvc');
const { ODataConventionModelBuilder: ODataModelConventionBuilder, ODataModelBuilder, DataConfiguration } = require('@themost/data');

class ODataJsonResult extends HttpResult {
    /**
     * @param {*=} data
     */
    constructor(data) {
        super();
        this.data = data;
        this.contentType = 'application/json;charset=utf-8';
        this.contentEncoding = 'utf8';
    }

    execute(context, callback) {
        var res = context.response;
        if (this.data == null) {
            res.writeHead(204);
            return callback();
        }
        res.writeHead(200);
        res.end(JSON.stringify(this.data));
        return callback();
    }
}

class ODataModelBuilderConfiguration {
    constructor() {
        //
    }

    /**
     *
     * @param {HttpApplication} app
     * @returns Promise<ODataModelBuilder|TypeError>
     */
    static config(app) {
        if (typeof app === 'undefined' || app === null) {
            return Promise.reject(new TypeError('Application may not be null'))
        }
        //create by default a new model convention builder
        var builder = new ODataModelConventionBuilder(new DataConfiguration(app.getConfigurationPath()));
        //initialize builder
        return builder.initialize().then(function() {
            //register service
            app.useStrategy(ODataModelBuilder, function() {
                return builder;
            });
            //return newly created builder for further processing
            return Promise.resolve(builder);
        });
    }

    /**
     *
     * @param {HttpApplication} app
     * @returns {ODataModelBuilder}
     */
    static configSync(app) {
        if (typeof app === 'undefined' || app === null) {
            return Promise.reject(new TypeError('Application may not be null'))
        }
        //create by default a new model convention builder
        // noinspection JSCheckFunctionSignatures
        var builder = new ODataModelConventionBuilder(new DataConfiguration(app.getConfigurationPath()));
        //initialize builder
        builder.initializeSync();
        //register service
        app.useStrategy(ODataModelBuilder, function() {
            return builder;
        });
        //return newly created builder for further processing
        return builder;
    }
}

module.exports = {
    ODataModelBuilderConfiguration,
    ODataJsonResult
}
