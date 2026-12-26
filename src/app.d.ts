// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {IncomingMessage, ServerResponse} from "http";
import {HttpContext} from "./context";
import {HttpConfiguration} from "./config";
import {AuthStrategy, EncryptionStrategy} from "./handlers";
import {LocalizationStrategy} from "./localization";
import {ApplicationBase, ConfigurationBase, SequentialEventEmitter} from "@themost/common";
import {RequestHandler} from 'express';

declare interface ApplicationOptions {
    port?: number | string;
    bind?: string;
    cluster?: number | string;
}

export declare interface HttpControllerConfiguration {
    configure(app: HttpApplication): void;
}

// tslint:disable-next-line:ban-types
declare type ServiceConstructor<T> = Function & { prototype: T };

export declare class HttpContextProvider {
    constructor(app: HttpApplication);

    create(req: IncomingMessage, res: ServerResponse): HttpContext;
}

export declare class HttpApplication extends SequentialEventEmitter implements ApplicationBase {
    constructor(executionPath: string);

    readonly configuration: ConfigurationBase;

    static getCurrent():HttpApplication;

    getConfiguration():HttpConfiguration;
    getEncryptionStrategy(): EncryptionStrategy;
    getAuthStrategy(): AuthStrategy;
    getLocalizationStrategy(): LocalizationStrategy;
    getExecutionPath(): string;
    mapExecutionPath(arg: string): string;
    useStaticContent(rootDir: string): HttpApplication;
    getConfigurationPath(): string;
    init(): HttpApplication;
    mapPath(arg: string): string;
    resolveUrl(appRelativeUrl: string): string;
    resolveETag(file: string, callback: (err?: Error, res?: string) => void): void;
    resolveMime(request: IncomingMessage): string;
    processRequest(context: HttpContext, callback: (err?: Error) => void): void;
    db(): any;
    getContextProvider(): HttpContextProvider;
    createContext(request: IncomingMessage, response: ServerResponse): HttpContext;
    executeExternalRequest(options: any,data: any, callback: (err?: Error, res?: any) => void): void;
    execute (fn: (context: HttpContext) => void): void;
    unattended (fn: (context: HttpContext) => void): void;
    executeRequest(options: any,  callback: (err?: Error, res?: any) => void): void;
    start(options?: ApplicationOptions): void;
    runtime(): RequestHandler;
    useController(name: string, controllerCtor: Function): this;
    useStrategy(serviceCtor: Function, strategyCtor: Function): this;
    useService(serviceCtor: Function): this;
    hasStrategy(serviceCtor: Function): boolean;
    hasService(serviceCtor: Function): boolean;
    getStrategy<T>(serviceCtor: ServiceConstructor<T>): T;
    getService<T>(serviceCtor: ServiceConstructor<T>): T;
}
