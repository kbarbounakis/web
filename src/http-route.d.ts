// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {HttpRouteConfiguration} from './config';

export declare type HttpRoutePatternFunction = () => string;
export declare type HttpRouteParserFunction = (value: string) => any;

export declare class HttpRoute {
    constructor(route?: string | HttpRouteConfiguration);
    isMatch(urlToMatch: string): boolean;
    routeData?: Record<string, any>;
    route?: HttpRouteConfiguration;
    routeIndex?: number;
    patterns: Record<string, HttpRoutePatternFunction>;
    parsers: Record<string, HttpRouteParserFunction>;
}

export declare function createInstance(route?: string | HttpRouteConfiguration): HttpRoute;
