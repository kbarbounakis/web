// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {
    PreExecuteResultHandler,
    AuthenticateRequestHandler,
    PreExecuteResultArgs
} from "@themost/web";
import {HttpContext} from "@themost/web";
import { ApplicationService } from '@themost/common';

export declare abstract class AuthStrategy extends ApplicationService {

    abstract setAuthCookie(thisContext: HttpContext, userName: string, options?: any);

    abstract getAuthCookie(thisContext: HttpContext): any;

    abstract login(thisContext: HttpContext, userName: string, userPassword: string);

    abstract logout(thisContext: HttpContext);

    abstract getUnattendedExecutionAccount(): string;

    abstract getOptions(): any;
}

export declare class DefaultAuthStrategy extends AuthStrategy {

    getAuthCookie(thisContext: HttpContext): any;

    getOptions(): any;

    getUnattendedExecutionAccount(): string;

    login(thisContext: HttpContext, userName: string, userPassword: string);

    logout(thisContext: HttpContext);

    setAuthCookie(thisContext: HttpContext, userName: string, options?: any);

}

export declare abstract class EncryptionStrategy extends ApplicationService {
    abstract encrypt(data: any);
    abstract decrypt(data: string);
}

export declare class DefaultEncryptionStrategy extends EncryptionStrategy {
    encrypt(data: any);
    decrypt(data: string);
}

export declare class AuthHandler implements AuthenticateRequestHandler, PreExecuteResultHandler {

    authenticateRequest(context: HttpContext, callback: (err?: Error) => void);

    preExecuteResult(args: PreExecuteResultArgs, callback: (err?: Error) => void);

}

export declare function createInstance(): AuthHandler;
