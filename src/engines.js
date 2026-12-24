// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import { ModuleLoaderStrategy } from '@themost/common';
import { EjsEngine } from './ejs';

/**
 * Returns a view engine module based on the given type.
 * The built-in engine (@themost/web/engines/ejs) is part of the bundle and cannot be loaded by path.
 * @param {import('./app').HttpApplication} app
 * @param {string} type
 * @returns {{createInstance: Function}}
 */
function getViewEngineModule(app, type) {
    if (/^@themost\/web\/(engines\/)?ejs(\.js)?$/.test(type)) {
        return EjsEngine;
    }
    const moduleLoader = app.getConfiguration().getStrategy(ModuleLoaderStrategy);
    return moduleLoader != null ? moduleLoader.require(type) : require(type);
}

export {
    getViewEngineModule
}
