// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
const { ModuleLoaderStrategy } = require('@themost/common');

/**
 * @interface
 * @property {string} serviceType
 * @property {string} strategyType
 */
class ServiceConfigurationElement {
    constructor() {
        //
    }
}

class ServicesConfiguration {
    constructor() {
        //
    }

    /**
     * Adds application services as they are defined in application configuration services section
     * @example
     * # config/app.json
     * {
     *      "services": [
     *          { "serviceType":"./services/my-service#MyService" },
     *          { "strategyType":"./services/my-service#MyStrategy", "serviceType":"./services/my-service#MyService" }
     *      ]
     * }
     *
     * @param {HttpApplication} app
     */
    static config(app) {
        /**
         * @type {Array<ServiceConfigurationElement>}
         */
        const services = app.getConfiguration().getSourceAt('services');
        if (Array.isArray(services) === false) {
            return;
        }
        const moduleLoader = app.getConfiguration().getStrategy(ModuleLoaderStrategy);
        /**
         * @param {string} type
         * @returns {*}
         */
        const resolveType = (type) => {
            const hashIndex = type.indexOf('#');
            if (hashIndex > -1) {
                const typeModule = moduleLoader.require(type.substring(0, hashIndex));
                return typeModule[type.substring(hashIndex + 1)];
            }
            return moduleLoader.require(type);
        };
        for (const service of services) {
            if (typeof service.serviceType === 'undefined' || service.serviceType === null) {
                throw new Error('Invalid configuration. Service type cannot be empty at this context.');
            }
            const StrategyCtor = resolveType(service.strategyType || service.serviceType);
            const ServiceCtor = resolveType(service.serviceType);
            app.useStrategy(ServiceCtor, StrategyCtor);
        }
    }
}

module.exports = {
    ServiceConfigurationElement,
    ServicesConfiguration
};
