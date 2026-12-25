// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {IncomingMessage, ServerResponse} from 'http';
import {HttpApplication} from "./app";
import {HttpConfiguration, HttpRouteConfiguration} from "./config";
import {DataModel, DefaultDataContext} from '@themost/data';
import {Stats} from 'fs';


export declare interface HttpContextRequest extends IncomingMessage {
	route?: HttpRouteConfiguration;
	routeData?: Record<string, unknown>;
	routeIndex?: number;
	body?: any;
	query?: Record<string, any>;
	params?: Record<string, any>;
	form?: Record<string, any>;
	files?: Record<string, any>;
	cookies?: Record<string, any>;
	session?: any;
	currentHandler?: any;
	currentExecutionPath?: string;
	currentExecutionFileStats?: Stats;
}


export declare class HttpContext extends DefaultDataContext {
    model(name: any): DataModel;
	constructor(httpRequest : IncomingMessage, httpResponse : ServerResponse);
	getApplication(): HttpApplication;
	getConfiguration(): HttpConfiguration;
	getParam(name : any): any;
	hasParam(name : any): boolean;
	init(): void;
	cookie(name : string, value : any, expires? : Date, domain? : string, cookiePath? : string): void;
	getCookie(name : string): any;
	moment(p : any): void;
	setCookie(name : string, value : any, expires? : Date, domain? : string, cookiePath? : string): void;
	setLangCookie(lang : any): void;
	removeCookie(name : string, domain? : string, cookiePath? : string): string;
	unattended(fn : Function, callback : Function): void;
	culture(value? : string): HttpContext;
	validateAntiForgeryToken(csrfToken? : string): void;
	writeFile(file : string): void;
	is(method : string | Array<any>): boolean;
	isPost(): boolean;
	handle(method : string | Array<any>, fn : Function):HttpContext;
	catch(callback : (() => void) | Function): HttpContext;
	// noinspection SpellCheckingInspection
	unhandle(fn : Function): HttpContext;
	handlePost(fn : Function): HttpContext;
	handleGet(fn : Function): HttpContext;
	handlePut(fn : Function): HttpContext;
	handleDelete(fn : Function): HttpContext;
	currentHandler(value? : any): HttpContext;
	translate(...text : string[]): string;
	engine(extension : string): void;
	request : HttpContextRequest;
	response: ServerResponse;
	resolveUrl(appRelativeUrl: string): string;
}


