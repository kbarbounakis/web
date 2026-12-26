// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {MapRequestHandler, PostMapRequestHandler, ProcessRequestHandler, ValidateRequestHandler} from "../types";
import {HttpContext} from "../context";

export declare class StaticHandler implements ValidateRequestHandler,
    MapRequestHandler,
    ProcessRequestHandler {

    constructor(rootDir: string);

    mapRequest(context: HttpContext, callback: (err?: Error) => void): void;

    processRequest(context: HttpContext, callback: (err?: Error) => void): void;

    validateRequest(context: HttpContext, callback: (err?: Error) => void): void;

}

export declare function createInstance(): StaticHandler;
