// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {PostMapRequestHandler} from "../../src/types";
import {HttpContext} from "../../src/context";

export declare class CorsHandler implements PostMapRequestHandler {
    postMapRequest(context: HttpContext, callback: (err?: Error) => void);

}

export declare function createInstance(): CorsHandler;
