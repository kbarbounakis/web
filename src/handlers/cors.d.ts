// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {PostMapRequestHandler} from "../types";
import {HttpContext} from "../context";

export declare class CorsHandler implements PostMapRequestHandler {
    postMapRequest(context: HttpContext, callback: (err?: Error) => void): void;

}

export declare function createInstance(): CorsHandler;
