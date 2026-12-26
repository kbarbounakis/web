// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {AuthorizeRequestHandler, MapRequestHandler, PostMapRequestHandler, ProcessRequestHandler} from "../types";
import {HttpContext} from "../context";

export declare class ViewHandler implements AuthorizeRequestHandler, MapRequestHandler, PostMapRequestHandler, ProcessRequestHandler {

    mapRequest(context: HttpContext, callback: (err?: Error) => void): void;
    postMapRequest(context: HttpContext, callback: (err?: Error) => void): void;
    processRequest(context: HttpContext, callback: (err?: Error) => void): void;
    authorizeRequest(context: HttpContext, callback: (err?: Error) => void): void;

}

export declare function createInstance(): ViewHandler;
