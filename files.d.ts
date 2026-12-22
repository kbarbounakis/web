// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
import {HttpContext} from "./context";

export declare abstract class FileStorage {

    abstract copyFrom(context: HttpContext, src: string, attrs: any, callback: (err?: Error, res?: any) => void): void;

    copyFromAsync(context: HttpContext, src: string, attrs: any): Promise<any>;

    abstract copyTo(context: HttpContext, item: any, dest: string, callback: (err?: Error, res?: any) => void): void;

    copyToAsync(context: HttpContext, item: any, dest: string): Promise<any>;

    abstract resolvePhysicalPath(context: HttpContext, item: any, callback: (err?: Error, res?: any) => void): void;

    resolvePhysicalPathAsync(context: HttpContext, item: any): Promise<any>;

    abstract resolveUrl(context: HttpContext, item: any, callback: (err?: Error, res?: any) => void): void;

    resolveUrlAsync(context: HttpContext, item: any): Promise<any>;

    abstract createReadStream(context: HttpContext, item: any, callback: (err?: Error, res?: any) => void): void;

    createReadStreamAsync(context: HttpContext, item: any): Promise<any>;

    abstract init(callback: (err?: Error, res?: any) => void): void;

    initAsync(): Promise<any>;

    abstract find(context: HttpContext, query: any, callback: (err?: Error, res?: any) => void): void;

    findAsync(context: HttpContext, query: any): Promise<any>;

    findOneAsync(context: HttpContext, query: any): Promise<any>;

    abstract findOne(context: HttpContext, query: any, callback: (err?: Error, res?: any) => void): void;

    abstract remove(context: HttpContext, item: any, callback: (err?: Error, res?: any) => void): void;

    removeAsync(context: HttpContext, item: any): Promise<any>;
}

export declare class AttachmentFileSystemStorage extends FileStorage {
    constructor(physicalPath: string);

    root: string;

    virtualPath: string;

    ensure(callback: (err?: Error) => void): void;

    save(context: HttpContext, item: any, callback: (err?: Error) => void): void;

    copyFrom(context: HttpContext, src: string, attrs: any, callback: (err?: Error, res?: any) => void): void;

    copyTo(context: HttpContext, item: any, dest: string, callback: (err?: Error, res?: any) => void): void;

    createReadStream(context: HttpContext, item: any, callback: (err?: Error, res?: any) => void): void;

    find(context: HttpContext, query: any, callback: (err?: Error, res?: any) => void): void;

    findOne(context: HttpContext, query: any, callback: (err?: Error, res?: any) => void): void;

    init(callback: (err?: Error, res?: any) => void): void;

    remove(context: HttpContext, item: any, callback: (err?: Error, res?: any) => void): void;

    resolvePhysicalPath(context: HttpContext, item: any, callback: (err?: Error, res?: any) => void): void;

    resolveUrl(context: HttpContext, item: any, callback: (err?: Error, res?: any) => void): void;

    exists(context: HttpContext, query: any, callback: (err?: Error, res?: any) => void): void;

}

