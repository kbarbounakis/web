// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {
    AuthHandler,
    BasicAuthHandler,
    CorsHandler,
    JsonHandler,
    MultipartHandler,
    NodeModulesHandler,
    NoopHandler,
    PostHandler,
    QuerystringHandler,
    RestrictAccess,
    RouteParamsHandler,
    StaticHandler,
    ViewHandler,
    XmlHandler
} from './handlers';

/**
 * Returns the built-in handler for a module path like @themost/web/handlers/auth.
 * Built-in handlers are part of the bundle and cannot be loaded by path.
 * @param {string} type
 * @returns {Function|undefined}
 */
function getHandlerModule(type) {
    const match = /^@themost\/web\/handlers\/([\w-]+)(\.js)?$/i.exec(type);
    if (match == null) {
        return;
    }
    // resolve classes on demand because of the circular dependency between handlers and this module
    switch (match[1]) {
        case 'auth': return AuthHandler;
        case 'basic-auth': return BasicAuthHandler;
        case 'cors': return CorsHandler;
        case 'json': return JsonHandler;
        case 'multipart': return MultipartHandler;
        case 'node-modules': return NodeModulesHandler;
        case 'noop': return NoopHandler;
        case 'post': return PostHandler;
        case 'querystring': return QuerystringHandler;
        case 'restrict-access': return RestrictAccess;
        case 'route-params': return RouteParamsHandler;
        case 'static': return StaticHandler;
        case 'view': return ViewHandler;
        case 'xml': return XmlHandler;
    }
}

export {
    getHandlerModule
}
