const path = require('path');
const fs = require('fs');
const os = require('os');
const { Writable } = require('stream');
const { SequentialEventEmitter, HtmlWriter, HttpNotFoundError, HttpForbiddenError, HttpMethodNotAllowedError } = require('@themost/common');
const {
    HttpResult,
    HttpContentResult,
    HttpJsonResult,
    HttpJavascriptResult,
    HttpEmptyResult,
    HttpXmlResult,
    HttpRedirectResult,
    HttpFileResult,
    HttpViewResult,
    HttpViewContext,
    HttpController,
    HttpNextResult
} = require('@themost/web');

/**
 * A writable stream which mimics a ServerResponse and collects everything written to it
 */
class MockResponse extends Writable {
    constructor() {
        super();
        this.statusCode = null;
        this.headers = {};
        this.chunks = [];
        this.ended = false;
    }
    writeHead(statusCode, headers) {
        this.statusCode = statusCode;
        Object.assign(this.headers, headers);
    }
    getHeader(name) {
        return this.headers[name];
    }
    _write(chunk, encoding, callback) {
        this.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
        callback();
    }
    end(...args) {
        this.ended = true;
        return super.end(...args);
    }
    get body() {
        return Buffer.concat(this.chunks).toString('utf8');
    }
}

/**
 * Executes an HttpResult and returns a promise
 * @param {HttpResult} result
 * @param {*} context
 */
function executeAsync(result, context) {
    return new Promise((resolve, reject) => {
        result.execute(context, (err) => {
            if (err) {
                return reject(err);
            }
            return resolve();
        });
    });
}

function createContext(extra) {
    return Object.assign({
        request: { headers: {}, url: '/test' },
        response: new MockResponse(),
        data: {}
    }, extra);
}

describe('mvc', () => {

    describe('HttpResult', () => {
        it('should create instance with defaults', () => {
            const result = new HttpResult();
            expect(result.contentType).toBe('text/html');
            expect(result.contentEncoding).toBe('utf8');
            expect(result.responseStatus).toBeUndefined();
        });

        it('should set status', () => {
            const result = new HttpResult();
            expect(result.status(403)).toBe(result);
            expect(result.responseStatus).toBe(403);
            expect(result.statusCode(401)).toBe(result);
            expect(result.responseStatus).toBe(401);
        });

        it('should write 204 when data is empty', async () => {
            const context = createContext();
            await executeAsync(new HttpResult(), context);
            expect(context.response.statusCode).toBe(204);
        });

        it('should write data', async () => {
            const context = createContext();
            const result = new HttpResult();
            result.data = 'Hello';
            await executeAsync(result.status(201), context);
            expect(context.response.statusCode).toBe(201);
            expect(context.response.headers['Content-Type']).toBe('text/html');
            expect(context.response.body).toBe('Hello');
        });
    });

    describe('HttpContentResult', () => {
        it('should be an instance of HttpResult', () => {
            const result = new HttpContentResult('<h1>Hello</h1>');
            expect(result).toBeInstanceOf(HttpResult);
            expect(result.data).toBe('<h1>Hello</h1>');
            expect(result.contentType).toBe('text/html');
            expect(result.contentEncoding).toBe('utf8');
        });

        it('should not enumerate data property', () => {
            const result = new HttpContentResult('Hello');
            expect(Object.keys(result)).not.toContain('data');
        });

        it('should use binary encoding for buffers', () => {
            const result = new HttpContentResult(Buffer.from('Hello'));
            expect(result.contentEncoding).toBe('binary');
            const other = new HttpContentResult('Hello');
            other.data = Buffer.from('World');
            expect(other.contentEncoding).toBe('binary');
        });

        it('should execute string content', async () => {
            const context = createContext();
            await executeAsync(new HttpContentResult('<h1>Hello</h1>'), context);
            expect(context.response.statusCode).toBe(200);
            expect(context.response.body).toBe('<h1>Hello</h1>');
        });

        it('should execute binary content', async () => {
            const context = createContext();
            const result = new HttpContentResult(Buffer.from('binary data'));
            result.contentType = 'application/octet-stream';
            await executeAsync(result, context);
            expect(context.response.statusCode).toBe(200);
            expect(context.response.headers['Content-Type']).toBe('application/octet-stream');
            expect(context.response.body).toBe('binary data');
        });
    });

    describe('HttpEmptyResult', () => {
        it('should do nothing', async () => {
            const context = createContext();
            const result = new HttpEmptyResult();
            expect(result).toBeInstanceOf(HttpResult);
            await executeAsync(result, context);
            expect(context.response.statusCode).toBeNull();
            expect(context.response.body).toBe('');
        });
    });

    describe('HttpNextResult', () => {
        it('should be an instance of HttpResult', () => {
            const result = new HttpNextResult();
            expect(result).toBeInstanceOf(HttpResult);
            expect(result.data).toBeUndefined();
        });
    });

    describe('HttpJsonResult', () => {
        it('should create instance', () => {
            const result = new HttpJsonResult({ message: 'Hello' });
            expect(result).toBeInstanceOf(HttpResult);
            expect(result.contentType).toBe('application/json;charset=utf-8');
            expect(result.data).toEqual({ message: 'Hello' });
        });

        it('should serialize data and ignore nulls', async () => {
            const context = createContext();
            await executeAsync(new HttpJsonResult({ message: 'Hello', empty: null }), context);
            expect(context.response.statusCode).toBe(200);
            expect(JSON.parse(context.response.body)).toEqual({ message: 'Hello' });
        });

        it('should write 204 when data is empty', async () => {
            const context = createContext();
            await executeAsync(new HttpJsonResult(null), context);
            expect(context.response.statusCode).toBe(204);
        });

        it('should use custom status', async () => {
            const context = createContext();
            await executeAsync(new HttpJsonResult({ code: 'E401' }).status(401), context);
            expect(context.response.statusCode).toBe(401);
        });

        it('should serialize errors', () => {
            const env = process.env.NODE_ENV;
            try {
                process.env.NODE_ENV = 'production';
                const result = new HttpJsonResult(new HttpNotFoundError());
                expect(result.data.type).toBe('HttpNotFoundError');
                expect(result.data.statusCode).toBe(404);
                expect(result.data.stack).toBeUndefined();
                process.env.NODE_ENV = 'development';
                const devResult = new HttpJsonResult(new Error('Something went wrong'));
                expect(devResult.data.type).toBe('Error');
                expect(devResult.data.message).toBe('Something went wrong');
                expect(devResult.data.stack).toBeTruthy();
            } finally {
                process.env.NODE_ENV = env;
            }
        });
    });

    describe('HttpJavascriptResult', () => {
        it('should accept only strings', () => {
            const result = new HttpJavascriptResult('var a = 1;');
            expect(result).toBeInstanceOf(HttpResult);
            expect(result.data).toBe('var a = 1;');
            expect(result.contentType).toBe('text/javascript;charset=utf-8');
            expect(new HttpJavascriptResult({ a: 1 }).data).toBeUndefined();
        });

        it('should execute', async () => {
            const context = createContext();
            await executeAsync(new HttpJavascriptResult('var a = 1;'), context);
            expect(context.response.headers['Content-Type']).toBe('text/javascript;charset=utf-8');
            expect(context.response.body).toBe('var a = 1;');
        });
    });

    describe('HttpXmlResult', () => {
        it('should create instance', () => {
            const result = new HttpXmlResult('<a/>');
            expect(result).toBeInstanceOf(HttpResult);
            expect(result.contentType).toBe('text/xml');
            expect(result.data).toBe('<a/>');
            expect(new HttpXmlResult(null).data).toBeUndefined();
        });

        it('should write string data', async () => {
            const context = createContext();
            await executeAsync(new HttpXmlResult('<message>Hello</message>'), context);
            expect(context.response.statusCode).toBe(200);
            expect(context.response.body).toBe('<message>Hello</message>');
        });

        it('should serialize objects', async () => {
            const context = createContext();
            await executeAsync(new HttpXmlResult({ message: 'Hello' }), context);
            expect(context.response.statusCode).toBe(200);
            expect(context.response.body).toContain('<message>Hello</message>');
        });

        it('should write 204 when data is empty', async () => {
            const context = createContext();
            await executeAsync(new HttpXmlResult(), context);
            expect(context.response.statusCode).toBe(204);
        });
    });

    describe('HttpRedirectResult', () => {
        it('should redirect', async () => {
            const context = createContext();
            const result = new HttpRedirectResult('/login');
            expect(result).toBeInstanceOf(HttpResult);
            expect(result.url).toBe('/login');
            await executeAsync(result, context);
            expect(context.response.statusCode).toBe(302);
            expect(context.response.headers['Location']).toBe('/login');
        });
    });

    describe('HttpFileResult', () => {
        const filePath = path.resolve(__dirname, 'files/lorem-ipsum.pdf');
        const mimes = [
            { extension: '.pdf', type: 'application/pdf' },
            { extension: '.txt', type: 'text/plain', encoding: 'utf-8' }
        ];
        function createFileContext(headers) {
            return createContext({
                request: { headers: headers || {} },
                getApplication() {
                    return {
                        getConfiguration() {
                            return { mimes };
                        }
                    };
                }
            });
        }

        it('should create instance', () => {
            const result = new HttpFileResult(filePath, 'file.pdf');
            expect(result).toBeInstanceOf(HttpResult);
            expect(result.physicalPath).toBe(filePath);
            expect(result.fileName).toBe('file.pdf');
        });

        it('should send file', async () => {
            const context = createFileContext();
            await executeAsync(new HttpFileResult(filePath), context);
            expect(context.response.statusCode).toBe(200);
            expect(context.response.headers['Content-Type']).toBe('application/pdf');
            expect(context.response.headers['ETag']).toBeTruthy();
            expect(Buffer.concat(context.response.chunks).equals(fs.readFileSync(filePath))).toBeTruthy();
        });

        it('should return 304 when etag matches', async () => {
            const context = createFileContext();
            await executeAsync(new HttpFileResult(filePath), context);
            const etag = context.response.headers['ETag'];
            const nextContext = createFileContext({ 'if-none-match': etag });
            await executeAsync(new HttpFileResult(filePath), nextContext);
            expect(nextContext.response.statusCode).toBe(304);
            expect(nextContext.response.ended).toBeTruthy();
        });

        it('should throw not found error', async () => {
            const context = createFileContext();
            await expect(executeAsync(new HttpFileResult(path.resolve(__dirname, 'files/missing.pdf')), context))
                .rejects.toBeInstanceOf(HttpNotFoundError);
            // a directory is not a file
            await expect(executeAsync(new HttpFileResult(path.resolve(__dirname, 'files')), context))
                .rejects.toBeInstanceOf(HttpNotFoundError);
        });

        it('should throw forbidden error for unknown mime type', async () => {
            const context = createFileContext();
            await expect(executeAsync(new HttpFileResult(filePath, 'file.unknown'), context))
                .rejects.toBeInstanceOf(HttpForbiddenError);
        });
    });

    describe('HttpViewResult', () => {
        let tmpDir;
        let engineModule;
        let context;

        beforeAll(() => {
            tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'themost-mvc-'));
            fs.mkdirSync(path.join(tmpDir, 'views', 'Hello'), { recursive: true });
            fs.mkdirSync(path.join(tmpDir, 'views', 'shared'), { recursive: true });
            fs.writeFileSync(path.join(tmpDir, 'views', 'Hello', 'index.html.test'), 'Hello <%= name %>');
            fs.writeFileSync(path.join(tmpDir, 'views', 'shared', 'common.html.test'), 'Common <%= name %>');
            // a minimal view engine which replaces <%= name %> with data.name
            engineModule = path.join(tmpDir, 'test-engine.js');
            fs.writeFileSync(engineModule, `
const fs = require('fs');
module.exports = {
    createInstance() {
        return {
            render(file, data, callback) {
                fs.readFile(file, 'utf8', (err, str) => {
                    if (err) { return callback(err); }
                    return callback(null, str.replace('<%= name %>', data && data.name));
                });
            }
        };
    }
};`);
        });

        afterAll(() => {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        });

        beforeEach(() => {
            const application = {
                mapPath(p) {
                    return path.join(tmpDir, p);
                },
                getConfiguration() {
                    return {
                        engines: [ { extension: 'test', type: engineModule } ],
                        getStrategy() {
                            return null;
                        }
                    };
                }
            };
            context = createContext({
                application,
                request: { headers: {}, url: '/hello/index.html' },
                data: { controller: 'hello', action: 'index' },
                getApplication() {
                    return application;
                }
            });
            const emitter = new SequentialEventEmitter();
            context.emit = emitter.emit.bind(emitter);
            context.on = emitter.on.bind(emitter);
        });

        it('should create instance', () => {
            const result = new HttpViewResult('index', { name: 'World' });
            expect(result).toBeInstanceOf(HttpResult);
            expect(result.name).toBe('index');
            expect(result.data).toEqual({ name: 'World' });
            expect(result.contentType).toBe('text/html;charset=utf-8');
            expect(new HttpViewResult().data).toEqual([]);
            expect(result.setName('other')).toBe(result);
            expect(result.name).toBe('other');
        });

        it('should resolve view path', async () => {
            const engine = { extension: 'test' };
            const resolve = (controller, view) => new Promise((resolve, reject) => {
                HttpViewResult.resolveViewPath(context, controller, view, engine, (err, result) => {
                    if (err) { return reject(err); }
                    return resolve(result);
                });
            });
            // controller name may be capitalized (compare case-insensitively for case-insensitive file systems)
            const indexPath = await resolve('hello', 'index');
            expect(indexPath.toLowerCase()).toBe(path.join(tmpDir, 'views', 'Hello', 'index.html.test').toLowerCase());
            expect(fs.existsSync(indexPath)).toBeTruthy();
            // fallback to shared views
            await expect(resolve('hello', 'common')).resolves.toBe(path.join(tmpDir, 'views', 'shared', 'common.html.test'));
            await expect(resolve('hello', 'missing')).resolves.toBeUndefined();
        });

        it('should render view of current action', async () => {
            await executeAsync(new HttpViewResult(null, { name: 'World' }), context);
            expect(context.response.statusCode).toBe(200);
            expect(context.response.headers['Content-Type']).toBe('text/html;charset=utf-8');
            expect(context.response.body).toBe('Hello World');
        });

        it('should render shared view', async () => {
            const result = new HttpViewResult('common', { name: 'World' });
            await executeAsync(result, context);
            expect(context.response.body).toBe('Common World');
            expect(result.result).toBe('Common World');
        });

        it('should emit pre and post execute events', async () => {
            const events = [];
            context.on('preExecuteResult', (event, callback) => {
                events.push('pre');
                event.target.data.name = 'Events';
                return callback();
            });
            context.on('postExecuteResult', (event, callback) => {
                events.push('post');
                event.target.result += '!';
                return callback();
            });
            await executeAsync(new HttpViewResult('index', { name: 'World' }), context);
            expect(events).toEqual(['pre', 'post']);
            expect(context.response.body).toBe('Hello Events!');
        });

        it('should throw not found error for missing view', async () => {
            const promise = executeAsync(new HttpViewResult('missing'), context);
            await expect(promise).rejects.toBeInstanceOf(HttpNotFoundError);
            await expect(promise).rejects.toHaveProperty('resource', '/hello/index.html');
        });
    });

    describe('HttpController', () => {
        it('should create instance', () => {
            const context = createContext();
            const controller = new HttpController(context);
            expect(controller.context).toBe(context);
        });

        it('should create results', () => {
            const controller = new HttpController(createContext());
            expect(controller.view({ a: 1 })).toBeInstanceOf(HttpViewResult);
            expect(controller.view({ a: 1 }).data).toEqual({ a: 1 });
            expect(controller.html()).toBeInstanceOf(HttpViewResult);
            expect(controller.htm()).toBeInstanceOf(HttpViewResult);
            expect(controller.js('var a = 1;')).toBeInstanceOf(HttpJavascriptResult);
            expect(controller.content('Hello')).toBeInstanceOf(HttpContentResult);
            expect(controller.json({ a: 1 })).toBeInstanceOf(HttpJsonResult);
            expect(controller.xml({ a: 1 })).toBeInstanceOf(HttpXmlResult);
            expect(controller.file('/tmp/file.txt', 'file.txt')).toBeInstanceOf(HttpFileResult);
            expect(controller.redirect('/login')).toBeInstanceOf(HttpRedirectResult);
            expect(controller.redirect('/login').url).toBe('/login');
            expect(controller.empty()).toBeInstanceOf(HttpEmptyResult);
            expect(controller.next()).toBeInstanceOf(HttpNextResult);
        });

        it('should create result based on context format', () => {
            const controller = new HttpController(createContext({ format: 'json' }));
            expect(controller.result({ a: 1 })).toBeInstanceOf(HttpJsonResult);
            controller.context.format = 'xml';
            expect(controller.result({ a: 1 })).toBeInstanceOf(HttpXmlResult);
            controller.context.format = 'html';
            expect(controller.result({ a: 1 })).toBeInstanceOf(HttpViewResult);
            controller.context.format = 'unknown';
            expect(() => controller.result({ a: 1 })).toThrow('Not implemented.');
            expect(() => new HttpController().result({ a: 1 })).toThrow('Http context cannot be empty at this context.');
        });

        it('should create javascript variables', () => {
            const controller = new HttpController(createContext());
            expect(controller.jsvar()).toBeInstanceOf(HttpEmptyResult);
            expect(controller.jsvar('')).toBeInstanceOf(HttpEmptyResult);
            expect(controller.jsvar('window.a').data).toBe('window.a = null;');
            expect(controller.jsvar('window.a', '1').data).toBe('window.a = 1;');
            const date = new Date();
            expect(controller.jsvar('window.a', date).data).toBe(`window.a = new Date(${date.valueOf()});`);
            expect(controller.jsvar('window.settings', { culture: 'en-US' }).data).toBe('window.settings = {"culture":"en-US"};');
        });

        it('should return forbidden error', () => {
            const controller = new HttpController(createContext());
            const callback = jest.fn();
            controller.forbidden(callback);
            expect(callback).toHaveBeenCalledWith(expect.any(HttpForbiddenError));
        });

        it('should handle default action', () => {
            const createActionContext = (method) => createContext({
                handleGet(fn) {
                    if (method === 'GET') { fn(); }
                    return {
                        unhandle(fn) {
                            if (method !== 'GET') { fn(); }
                        }
                    };
                }
            });
            let callback = jest.fn();
            new HttpController(createActionContext('GET')).action(callback);
            expect(callback).toHaveBeenCalledWith(null, expect.any(HttpViewResult));
            callback = jest.fn();
            new HttpController(createActionContext('POST')).action(callback);
            expect(callback).toHaveBeenCalledWith(expect.any(HttpMethodNotAllowedError));
        });

        it('should return a promise', async () => {
            const controller = new HttpController(createContext());
            const value = await controller.toPromise(function(resolve) {
                return resolve(this);
            });
            expect(value).toBe(controller);
        });

        it('should be extended', () => {
            class HelloController extends HttpController {
                index() {
                    return this.json({ message: 'Hello' });
                }
            }
            const context = createContext();
            const controller = new HelloController(context);
            expect(controller).toBeInstanceOf(HttpController);
            expect(controller.context).toBe(context);
            expect(controller.index().data).toEqual({ message: 'Hello' });
        });
    });

    describe('HttpViewContext', () => {
        it('should create instance', () => {
            const context = createContext();
            const viewContext = new HttpViewContext(context);
            expect(viewContext).toBeInstanceOf(SequentialEventEmitter);
            expect(viewContext.context).toBe(context);
            expect(viewContext.body).toBe('');
            expect(viewContext.title).toBe('');
            expect(viewContext.layout).toBeNull();
            expect(viewContext.data).toBeNull();
        });

        it('should get writer', () => {
            const viewContext = new HttpViewContext(createContext());
            expect(viewContext.writer).toBeInstanceOf(HtmlWriter);
            expect(viewContext.writer).toBe(viewContext.writer);
            expect(viewContext.writer.indent).toBe(false);
        });

        it('should get model', () => {
            const model = {};
            const context = createContext({
                params: { controller: 'user' },
                model: jest.fn().mockReturnValue(model)
            });
            const viewContext = new HttpViewContext(context);
            expect(viewContext.model).toBe(model);
            expect(context.model).toHaveBeenCalledWith('user');
            context.params = {};
            expect(viewContext.model).toBeNull();
        });

        it('should call init', () => {
            const init = jest.fn();
            class CustomViewContext extends HttpViewContext {
                init() {
                    init(this.context);
                }
            }
            const context = createContext();
            new CustomViewContext(context);
            expect(init).toHaveBeenCalledWith(context);
        });

        it('should translate', () => {
            const context = createContext({
                translate: jest.fn().mockReturnValue('Γεια')
            });
            const viewContext = new HttpViewContext(context);
            expect(viewContext.translate('Hello', 'lib')).toBe('Γεια');
            expect(context.translate).toHaveBeenCalledWith('Hello', 'lib');
        });

        it('should render url', () => {
            const executeRequest = jest.fn((options, callback) => callback(null, { body: 'Rendered' }));
            const context = createContext({
                getApplication() {
                    return { executeRequest };
                }
            });
            context.request.headers.cookie = 'a=1';
            const viewContext = new HttpViewContext(context);
            const callback = jest.fn();
            viewContext.render('/partial/view.html', callback);
            expect(executeRequest).toHaveBeenCalledWith({ url: '/partial/view.html', cookie: 'a=1' }, expect.any(Function));
            expect(callback).toHaveBeenCalledWith(null, 'Rendered');
        });
    });
});
