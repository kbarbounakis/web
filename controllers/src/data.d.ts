// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2025, THEMOST LP All rights reserved
import {HttpController} from "@themost/web";
export declare class HttpDataController extends HttpController {
    model: any;
    new(callback: (err?: Error, res?: any) => void):void;
    edit(callback: (err?: Error, res?: any) => void):void;
    schema(callback: (err?: Error, res?: any) => void):void;
    show(callback: (err?: Error, res?: any) => void):void;
    remove(callback: (err?: Error, res?: any) => void):void;
    filter(callback: (err?: Error, res?: any) => void):void;
    index(callback: (err?: Error, res?: any) => void):void;
    association(callback: (err?: Error, res?: any) => void):void;
}
