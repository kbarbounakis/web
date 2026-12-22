// MOST Web Framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {
    ApplicationBase,
    ApplicationService,
    SequentialEventEmitter
} from "@themost/common";
import {HttpContext} from "./context";

export declare class HttpViewEngine extends SequentialEventEmitter {
    context: HttpContext;
    getContext():HttpContext;
    render(file: string, data: any, callback: (err?: Error) => void): void;
}

export declare class HttpApplicationService extends ApplicationService {
    constructor(app: ApplicationBase);
    getApplication(): ApplicationBase;
}

export declare interface PreExecuteResultArgs {
    context?: HttpContext;
    target?: any;
}

export declare interface BeginRequestHandler {
    beginRequest(context: HttpContext, callback: (err?: Error) => void): void;
}

export declare interface ValidateRequestHandler {
    validateRequest(context: HttpContext, callback: (err?: Error) => void): void;
}

export declare interface AuthenticateRequestHandler {
    authenticateRequest(context: HttpContext, callback: (err?: Error) => void): void;
}

export declare interface AuthorizeRequestHandler {
    authorizeRequest(context: HttpContext, callback: (err?: Error) => void): void;
}


export declare interface MapRequestHandler {
    mapRequest(context: HttpContext, callback: (err?: Error) => void): void;
}


export declare interface PostMapRequestHandler {
    postMapRequest(context: HttpContext, callback: (err?: Error) => void): void;
}

export declare interface ProcessRequestHandler {
    processRequest(context: HttpContext, callback: (err?: Error) => void): void;
}

export declare interface PreExecuteResultHandler {
    preExecuteResult(args: PreExecuteResultArgs, callback: (err?: Error) => void): void;
}

export declare interface PostExecuteResultHandler {
    postExecuteResult(args: PreExecuteResultArgs, callback: (err?: Error) => void): void;
}

export declare interface EndRequestHandler {
    endRequest(context: HttpContext, callback: (err?: Error) => void): void;
}


export declare class HttpHandler implements BeginRequestHandler,
    ValidateRequestHandler, AuthenticateRequestHandler, AuthorizeRequestHandler,
    MapRequestHandler, PostMapRequestHandler, PreExecuteResultHandler, PostExecuteResultHandler,
    EndRequestHandler {
    static readonly Events: string[];
    beginRequest(context: HttpContext, callback: (err?: Error) => void): void;
    authenticateRequest(context: HttpContext, callback: (err?: Error) => void): void;
    authorizeRequest(context: HttpContext, callback: (err?: Error) => void): void;
    endRequest(context: HttpContext, callback: (err?: Error) => void): void;
    mapRequest(context: HttpContext, callback: (err?: Error) => void): void;
    postExecuteResult(args: PreExecuteResultArgs, callback: (err?: Error) => void): void;
    postMapRequest(context: HttpContext, callback: (err?: Error) => void): void;
    preExecuteResult(args: PreExecuteResultArgs, callback: (err?: Error) => void): void;
    validateRequest(context: HttpContext, callback: (err?: Error) => void): void;

}
