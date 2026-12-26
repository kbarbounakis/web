// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {MapRequestHandler} from "../types";
import {HttpContext} from "../context";

export declare class RouteParamsHandler implements MapRequestHandler {
    mapRequest(context: HttpContext, callback: (err?: Error) => void): void;

}

export declare function createInstance(): RouteParamsHandler;
