// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
export declare class DecoratorError extends Error {
    //
}

export declare interface HttpParamAttributeOptions {
    name: string;
    type?: string;
    pattern?: any;
    minValue?: any;
    maxValue?: any;
    minLength?: number;
    maxLength?: number;
    required?: boolean;
    message?: string;
}

export declare  interface HttpGetAnnotation {
    httpGet?: boolean;
}

export declare  interface HttpPostAnnotation {
    httpPost?: boolean;
}

export declare  interface HttpPutAnnotation {
    httpPut?: boolean;
}

export declare  interface HttpDeleteAnnotation {
    httpDelete?: boolean;
}

export declare  interface HttpPatchAnnotation {
    httpPatch?: boolean;
}

export declare  interface HttpHeadAnnotation {
    httpHead?: boolean;
}

export declare  interface HttpOptionsAnnotation {
    httpOptions?: boolean;
}

export declare  interface HttpAuthorizeAnnotation {
    authorize?: boolean;
}

export declare  interface HttpAnyAnnotation extends HttpGetAnnotation, HttpPostAnnotation, HttpPutAnnotation, HttpDeleteAnnotation, HttpPatchAnnotation, HttpHeadAnnotation, HttpOptionsAnnotation {
}

export declare  interface HttpActionAnnotation {
    httpAction?: string;
}

export declare  interface HttpRouteIndexAnnotation {
    httpRouteIndex?: number;
}

export declare interface HttpControllerAnnotation {
    httpController?: boolean;
    httpControllerName?: string;
}

/**
 * Defines an HTTP action that accepts any HTTP method
 */
export declare function httpAny(): MethodDecorator;

/**
 * Defines an HTTP GET action
 */
export declare function httpGet(): MethodDecorator;

/**
 * Defines an HTTP POST action
 */
export declare function httpPost(): MethodDecorator;

/**
 * Defines an HTTP PUT action
 */
export declare function httpPut(): MethodDecorator;

/**
 * Defines an HTTP DELETE action
 */
export declare function httpDelete(): MethodDecorator;

/**
 * Defines an HTTP PATCH action
 */
export declare function httpPatch(): MethodDecorator;

/**
 * Defines an HTTP HEAD action
 */
export declare function httpHead(): MethodDecorator;

/**
 * Defines an HTTP OPTIONS action
 */
export declare function httpOptions(): MethodDecorator;

/**
 * Defines an HTTP action by declaring action name
 * @param {string} name - The name of the HTTP action
 */
export declare function httpAction(name: string): MethodDecorator;
/**
 * Defines an HTTP action parameter
 * @param {HttpParamAttributeOptions} attrs
 */
export declare function httpParam(attrs: HttpParamAttributeOptions): ParameterDecorator;
/**
 * Defines an HTTP authorize attribute
 */
export declare function httpAuthorize(): MethodDecorator;
/**
 * Defines an HTTP controller
 * @param {string=} name
 */
export declare function httpController(name?: string): ClassDecorator;

/**
 * Defines an http route that is going to be registered by an http controller
 * @param {string} url
 * @param {string=} format
 * @param {number=} index
 */
export declare function httpRoute(url: string, format?: string, index?: number): MethodDecorator;

interface Object {
    defineDecorator(proto: any, key: string, decorator: (MethodDecorator | ClassDecorator | PropertyDecorator | ParameterDecorator)): void;
}

/**
 *
 * @param {Object|Function} proto - The constructor function of a class or the prototype of a class
 * @param {string} key - The name of the property or method where the decorator will be included
 * @param {Function} decorator - The decorator to be included
 */
export declare function defineDecorator(proto: any, key: string, decorator: (MethodDecorator | ClassDecorator | PropertyDecorator | ParameterDecorator)): void;
/**
 * Defines an HTTP action filter consumer
 * @param {string} name
 * @param {Function} consumer
 * @returns {Function}
 */
export declare function httpActionConsumer(name: string, consumer: Function): Function;
