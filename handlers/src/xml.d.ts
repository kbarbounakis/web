// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {BeginRequestHandler, ValidateRequestHandler} from "../../src/types";
import {HttpContext} from "../../src/context";

export declare class XmlHandler implements ValidateRequestHandler, BeginRequestHandler {
    beginRequest(context: HttpContext, callback: (err?: Error) => void): void;
    validateRequest(context: HttpContext, callback: (err?: Error) => void): void;
}

export declare function createInstance(): XmlHandler;
