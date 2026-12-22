// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {ConfigurationBase} from "@themost/common";

export declare interface MimeTypeConfiguration {
    extension: string;
    type: string;
}

export declare interface HttpViewEngineConfiguration {
    name: string;
    type: string;
    extension: string;
}

export declare interface HttpRouteConfiguration {
    /**
     * Route url pattern e.g. /:controller/:id/:action.html, /users/{id:int}/edit.html
     */
    url: string;
    /**
     * The controller action. Overrides the :action parameter extracted from url.
     */
    action?: string;
    /**
     * The controller name. Overrides the :controller parameter extracted from url.
     */
    controller?: string;
    /**
     * The response format e.g. json, xml, html
     */
    format?: string;
    /**
     * The response mime type e.g. application/json
     */
    mime?: string;
    /**
     * Default parameters which are going to be added to context params
     */
    params?: Record<string, unknown>;
    /**
     * A view path which overrides the default view path
     */
    path?: string;
    name?: string;
    /**
     * Indicates whether the route serves a static view
     */
    static?: boolean;
    /**
     * A comma-separated list of allowed HTTP methods e.g. GET,HEAD,OPTIONS or *
     */
    allow?: string;
    /**
     * CORS: allowed origins (Access-Control-Allow-Origin)
     */
    allowOrigin?: string;
    /**
     * CORS: allowed headers (Access-Control-Allow-Headers)
     */
    allowHeaders?: string;
    /**
     * CORS: allow credentials (Access-Control-Allow-Credentials)
     */
    allowCredentials?: boolean;
    /**
     * CORS: allowed methods (Access-Control-Allow-Methods)
     */
    allowMethods?: string;
}

export declare interface HttpHandlerConfiguration {
    name: string;
    type: string;
}

export declare class HttpConfiguration extends ConfigurationBase {
    constructor(configPath: string);

    readonly engines:Array<HttpViewEngineConfiguration>;
    readonly routes:Array<HttpRouteConfiguration>;
    readonly mimes:Array<MimeTypeConfiguration>;
    readonly handlers:Array<HttpHandlerConfiguration>;
    readonly controllers:Array<any>;

    getMimeType(extension: string):MimeTypeConfiguration;


}
