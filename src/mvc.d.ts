// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2025, THEMOST LP All rights reserved
import {HttpContext} from "./context";
import {HtmlWriter, SequentialEventEmitter} from "@themost/common";
import {HttpViewEngineConfiguration} from "./config";

export declare class HttpResult {
    constructor();
    contentType?: string;
    contentEncoding?: string;
    responseStatus?: number;
    data?: any;

    /**
     * @deprecated Use HttpResult.status(number) instead.
     */
    statusCode(status?: number): this;
    status(status?: number): this;
    execute(context: HttpContext, callback: (err?: Error) => void): void;
}

export declare class HttpContentResult extends HttpResult {
    constructor(content: string | Buffer);
    data: any;
}

export declare class HttpEmptyResult extends HttpResult {
    constructor();
}

export declare class HttpJsonResult extends HttpResult {
    constructor(data: any);
    data: any;
}

export declare class HttpJavascriptResult extends HttpResult {
    constructor(data?: string);
    data: any;
}

export declare class HttpXmlResult extends HttpResult {
    constructor(data?: any);
    data: any;
}

export declare class HttpRedirectResult extends HttpResult {
    constructor(url: string);
    url: string;
}

export declare class HttpFileResult extends HttpResult {
    constructor(physicalPath: string, fileName?: string);
    physicalPath: string;
    fileName?: string;
}

export declare class HttpViewResult extends HttpResult {
    constructor(name?: string, data?: any);
    name?: string;
    data: any;
    /**
     * The rendered view, available after execution
     */
    result?: string;
    setName(name: string): this;
    static resolveViewPath(context: HttpContext, controller: string, view: string, engine: HttpViewEngineConfiguration, callback: (err?: Error, res?: string) => void): void;
}

export declare class HttpNextResult extends HttpResult {
    constructor();
}

export declare type PromiseResolverFunction<T = any> = (resolve: (value?: T) => void, reject?: (reason?: any) => void, notify?: (progress?: any) => void) => void;

export declare class HttpController {
    constructor(context?: HttpContext);
    context: HttpContext;
    view(data?: any): HttpViewResult;
    result(data?: any): HttpResult;
    forbidden(callback: (err?: Error) => void): void;
    html(data?: any): HttpViewResult;
    htm(data?: any): HttpViewResult;
    js(script?: string): HttpJavascriptResult;
    jsvar(name: string, obj?: any): HttpJavascriptResult | HttpEmptyResult;
    action(callback: (err?: Error, result?: HttpViewResult) => void): void;
    content(content?: string | Buffer): HttpContentResult;
    json(data?: any): HttpJsonResult;
    xml(data?: any): HttpXmlResult;
    file(physicalPath: string, fileName?: string): HttpFileResult;
    redirect(url: string): HttpRedirectResult;
    empty(): HttpEmptyResult;
    next(): HttpNextResult;
    toPromise<T = any>(resolver: PromiseResolverFunction<T>): Promise<T>;
}

export declare class HttpViewContext extends SequentialEventEmitter {
    constructor(context: HttpContext);
    body: string;
    title: string;
    layout?: string;
    data?: any;
    context: HttpContext;
    readonly writer: HtmlWriter;
    readonly model: any;
    render(url: string, callback: (err?: Error, res?: string) => void): void;
    init(): void;
    translate(s: string, lib?: string): string;
}
