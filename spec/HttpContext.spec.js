const { mkdtempSync, rmSync, writeFileSync } = require('fs');
const { tmpdir } = require('os');
const { join, resolve } = require('path');
const { HttpForbiddenError, ModuleLoaderStrategy } = require('@themost/common');
const { DefaultDataContext } = require('@themost/data');
const { HttpApplication, HttpContext, EjsEngine } = require('@themost/web');
const { createInstance } = require('../src/context');
const { finalizeAppAsync } = require('./TestUtils');

describe('HttpContext', () => {
    /**
     * @type {import('@themost/web').HttpApplication}
     */
    let app;
    beforeAll(() => {
        app = new HttpApplication(resolve(__dirname, 'app1'));
        app.getConfiguration().mimes.push(
            { extension: '.html', type: 'text/html' },
            { extension: '.json', type: 'application/json' }
        );
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    afterAll(async () => {
        await finalizeAppAsync(app);
    });

    const createContext = (request) => {
        const response = { setHeader: jest.fn() };
        return app.createContext(Object.assign({ url: '/', method: 'GET', headers: {} }, request), response);
    };

    it('should create instance', () => {
        const context = createContext();
        expect(context).toBeInstanceOf(HttpContext);
        expect(context).toBeInstanceOf(DefaultDataContext);
        expect(context.getApplication()).toBe(app);
        expect(context.getConfiguration()).toBe(app.getConfiguration());
        expect(context.name).toBe('default');
        expect(context.user).toBe(null);
        for (const key of ['application', 'mime', 'format', 'data', 'cookies']) {
            const descriptor = Object.getOwnPropertyDescriptor(context, key);
            expect(descriptor.enumerable).toBe(false);
            expect(descriptor.configurable).toBe(false);
        }
    });

    it('should call init() of derived class after initialization', () => {
        class CustomContext extends HttpContext {
            init() {
                this.initialized = this.request != null && this.params != null && typeof this.getDb === 'function';
            }
        }
        expect(new CustomContext({ headers: {} }, {}).initialized).toBe(true);
    });

    it('should get format and mime', () => {
        expect(createContext({ url: '/index.html?a=1' }).format).toBe('html');
        expect(createContext({ headers: { accept: 'application/json' } }).format).toBe('json');
        expect(createContext({ headers: { accept: 'application/unknown' } }).format).toBe(null);
        expect(createContext({ headers: { accept: 'text/html,*/*;q=0.8' } }).mime.type).toBe('text/html');
    });

    it('should get route data and params', () => {
        const context = createContext({ routeData: { id: 5 } });
        expect(context.data).toEqual({ id: 5 });
        context.params = { Name: 'test' };
        expect(context.getParam('name')).toBe('test');
        expect(context.hasParam('name')).toBe(true);
        expect(context.hasParam('other')).toBe(false);
    });

    it('should get and set cookies', () => {
        const context = createContext({ headers: { cookie: 'a=1; b=2' } });
        expect(context.cookies).toEqual({ a: '1', b: '2' });
        expect(context.getCookie('b')).toBe('2');
        context.setCookie('c', '3');
        expect(context.response.setHeader).toHaveBeenCalledWith('Set-Cookie', 'c=3;path=/');
        context.removeCookie('c');
        expect(context.response.setHeader).toHaveBeenLastCalledWith('Set-Cookie',
            'c=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/');
    });

    it('should get and set culture', () => {
        const context = createContext({ headers: { 'accept-language': 'en-US,en;q=0.9' } });
        expect(context.culture()).toMatch(/^en/);
        context.culture('el');
        expect(context.culture()).toBe('el');
    });

    it('should handle http method', async () => {
        const context = createContext({ method: 'POST' });
        expect(context.is('*')).toBe(true);
        expect(context.is(['get', 'post'])).toBe(true);
        expect(context.isPost()).toBe(true);
        const unhandled = jest.fn();
        const self = await new Promise((resolve) => {
            context.handleGet(unhandled).handlePost(function() {
                resolve(this);
            }).unhandle(unhandled);
        });
        expect(self).toBe(context);
        expect(unhandled).not.toHaveBeenCalled();
    });

    it('should execute in unattended mode and restore user', async () => {
        const context = createContext();
        context.user = { name: 'user1' };
        const account = app.getAuthStrategy().getUnattendedExecutionAccount();
        await new Promise((resolve, reject) => {
            context.unattended(function(cb) {
                try {
                    expect(this.user.name).toBe(account);
                    expect(this.interactiveUser.name).toBe('user1');
                    return cb();
                } catch (err) {
                    return cb(err);
                }
            }, (err) => err ? reject(err) : resolve());
        });
        expect(context.user.name).toBe('user1');
        expect(context.interactiveUser).toBeUndefined();
    });

    it('should validate anti-forgery token', () => {
        // use a reversible encoding in order to test validation without the underlying cipher
        const encrypt = (data) => Buffer.from(JSON.stringify(data)).toString('hex');
        jest.spyOn(app.getEncryptionStrategy(), 'decrypt').mockImplementation(
            (data) => Buffer.from(data, 'hex').toString());
        const token = encrypt({ id: 1, date: new Date() });
        const context = createContext({ headers: { cookie: `.CSRF=${token}` } });
        expect(() => context.validateAntiForgeryToken(token)).not.toThrow();
        expect(() => context.validateAntiForgeryToken(encrypt({ id: 2, date: new Date() }))).toThrow('forgery was detected');
        expect(() => context.validateAntiForgeryToken()).toThrow('Invalid cross-site');
    });

    it('should create instance using createInstance()', () => {
        const request = { headers: {} };
        const response = {};
        const context = createInstance(request, response);
        expect(context).toBeInstanceOf(HttpContext);
        expect(context.request).toBe(request);
        expect(context.response).toBe(response);
    });

    it('should get mime from params and format from route', () => {
        const context = createContext();
        context.params = { mime: 'application/json' };
        expect(context.mime.extension).toBe('.json');
        expect(createContext({ url: '/index.html', route: { format: 'xml' } }).format).toBe('xml');
    });

    it('should ignore missing or invalid params', () => {
        const context = createContext();
        expect(context.getParam('name')).toBeUndefined();
        expect(context.getParam(1)).toBeUndefined();
        expect(context.hasParam(1)).toBe(false);
        context.params = undefined;
        expect(context.getParam('name')).toBeUndefined();
        expect(context.hasParam('name')).toBe(false);
    });

    it('should get params from an object without prototype', () => {
        const context = createContext();
        context.params = Object.assign(Object.create(null), { name: 'test' });
        expect(context.getParam('name')).toBe('test');
        expect(context.hasParam('name')).toBe(true);
        context.params = { hasOwnProperty: 'test' };
        expect(context.getParam('hasOwnProperty')).toBe('test');
    });

    it('should set cookie options', () => {
        const context = createContext();
        const expires = new Date('2030-01-01T00:00:00Z');
        context.setCookie('a', '1', expires, 'example.com', '/app');
        expect(context.response.setHeader).toHaveBeenLastCalledWith('Set-Cookie',
            `a=1;expires=${expires.toUTCString()};domain=example.com;path=/app`);
        context.setLangCookie('el');
        expect(context.response.setHeader).toHaveBeenLastCalledWith('Set-Cookie', '.LANG=el;path=/');
    });

    it('should validate cookie arguments', () => {
        const context = createContext();
        // these methods throw strings instead of errors
        expect(() => context.setCookie(1, 'value')).toThrow('[name] must be a string');
        expect(() => context.setCookie('name', 1)).toThrow('[value] must be a string');
        expect(() => context.removeCookie(1)).toThrow('[name] must be a string');
        expect(context.response.setHeader).not.toHaveBeenCalled();
    });

    it('should resolve culture from cookie, param, header or default', () => {
        const localization = app.getLocalizationStrategy();
        jest.spyOn(localization, 'getCultures').mockReturnValue(['en-us', 'el-gr', 'fr-fr']);
        jest.spyOn(localization, 'getDefaultCulture').mockReturnValue('en-us');
        const headers = { 'accept-language': 'fr-FR,fr;q=0.9' };
        expect(createContext({ headers }).culture()).toBe('fr-fr');
        // param precedes header
        const context = createContext({ headers });
        context.params = { lang: 'el' };
        expect(context.culture()).toBe('el-gr');
        // cookie precedes param
        const context1 = createContext({ headers: Object.assign({ cookie: '.LANG=en-us' }, headers) });
        context1.params = { lang: 'el' };
        expect(context1.culture()).toBe('en-us');
        // unknown culture
        expect(createContext({ headers: { 'accept-language': 'de' } }).culture()).toBe('en-us');
        expect(createContext().culture()).toBe('en-us');
    });

    it('should get moment with context culture', () => {
        const context = createContext();
        context.culture('el');
        const value = context.moment(new Date(2024, 0, 1));
        expect(value.locale()).toBe('el');
        expect(value.year()).toBe(2024);
    });

    it('should translate text with context culture', () => {
        const context = createContext();
        context.culture('el');
        const getLocaleString = jest.spyOn(app.getLocalizationStrategy(), 'getLocaleString').mockReturnValue('Γεια');
        expect(context.translate('Hello %s', 'World')).toBe('Γεια');
        expect(getLocaleString).toHaveBeenCalledWith('el', 'Hello %s', 'World');
    });

    it('should restore user when unattended execution fails', () => {
        const context = createContext();
        context.user = { name: 'user1' };
        const error = new Error('failed');
        const callback = jest.fn();
        context.unattended(() => {
            throw error;
        }, callback);
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith(error);
        expect(context.user.name).toBe('user1');
        expect(context.interactiveUser).toBeUndefined();
        expect(context._unattended).toBeUndefined();
    });

    it('should support nested unattended execution', () => {
        const context = createContext();
        context.user = { name: 'user1' };
        const account = app.getAuthStrategy().getUnattendedExecutionAccount();
        const users = [];
        const callback = jest.fn();
        context.unattended((cb) => {
            context.unattended((innerCallback) => {
                users.push(context.user.name);
                innerCallback(null, 'result');
            }, (err, result) => {
                // the outer execution is still unattended
                users.push(context.user.name);
                cb(err, result);
            });
        }, callback);
        expect(users).toEqual([account, account]);
        expect(callback).toHaveBeenCalledWith(null, 'result');
        expect(context.user.name).toBe('user1');
    });

    it('should reject missing, malformed or expired anti-forgery token', () => {
        const encode = (data) => Buffer.from(JSON.stringify(data)).toString('hex');
        jest.spyOn(app.getEncryptionStrategy(), 'decrypt').mockImplementation(
            (data) => Buffer.from(data, 'hex').toString());
        const token = encode({ id: 1, date: new Date() });
        const context = createContext({ headers: { cookie: `.CSRF=${token}` } });
        expect(() => context.validateAntiForgeryToken('')).toThrow('Empty cross-site');
        expect(() => context.validateAntiForgeryToken('zz')).toThrow('Invalid cross-site request forgery data');
        expect(() => createContext().validateAntiForgeryToken(token)).toThrow('Missing cross-site');
        // get token from params
        context.params = { _CSRFToken: token };
        expect(() => context.validateAntiForgeryToken()).not.toThrow();
        const expired = encode({ id: 1, date: new Date(Date.now() - 24 * 60 * 60 * 1000) });
        const expiredContext = createContext({ headers: { cookie: `.CSRF=${expired}` } });
        expect(() => expiredContext.validateAntiForgeryToken(expired)).toThrow('forgery was detected');
    });

    describe('writeFile()', () => {
        let directory;
        beforeAll(() => {
            directory = mkdtempSync(join(tmpdir(), 'http-context-'));
            writeFileSync(join(directory, 'index.html'), '<p>Hello</p>');
            writeFileSync(join(directory, 'index.unknown'), 'Hello');
        });
        afterAll(() => {
            rmSync(directory, { recursive: true, force: true });
        });

        const writeFile = (context, file) => new Promise((resolve, reject) => {
            Object.assign(context.response, { writeHead: jest.fn(), write: jest.fn(), end: resolve });
            try {
                context.writeFile(file);
            } catch (err) {
                reject(err);
            }
        });

        it('should write file', async () => {
            const context = createContext();
            await writeFile(context, join(directory, 'index.html'));
            expect(context.response.writeHead).toHaveBeenCalledWith(200, { 'Content-Type': 'text/html' });
            expect(context.response.write).toHaveBeenCalledWith('<p>Hello</p>', 'binary');
        });

        it('should reject missing file or unknown mime type', async () => {
            const context = createContext();
            await expect(writeFile(context, join(directory, 'missing.html'))).rejects.toThrow(HttpForbiddenError);
            await expect(writeFile(context, join(directory, 'index.unknown'))).rejects.toThrow(HttpForbiddenError);
        });
    });

    it('should not match invalid http method', () => {
        const context = createContext({ method: 'PUT' });
        expect(context.is('put')).toBe(true);
        expect(context.is('GET')).toBe(false);
        expect(context.is(['GET', 'POST'])).toBe(false);
        expect(context.is(null)).toBe(false);
        context.request = null;
        expect(context.is('PUT')).toBe(false);
    });

    it.each([
        ['handleGet', 'GET'],
        ['handlePost', 'POST'],
        ['handlePut', 'PUT'],
        ['handleDelete', 'DELETE']
    ])('should use %s() to handle %s', async (name, method) => {
        const context = createContext({ method });
        await new Promise((resolve) => {
            expect(context[name](resolve)).toBe(context);
        });
        expect(context.handled).toBe(true);
        const other = createContext({ method: 'PATCH' });
        const handler = jest.fn();
        const unhandled = jest.fn();
        other[name](handler).unhandle(unhandled);
        await new Promise((resolve) => setImmediate(resolve));
        expect(handler).not.toHaveBeenCalled();
        expect(unhandled).toHaveBeenCalledTimes(1);
    });

    it('should catch context error', async () => {
        const context = createContext();
        const error = new Error('failed');
        const received = await new Promise((resolve) => {
            expect(context.catch(resolve)).toBe(context);
            context.emit('error', { error }, () => {});
        });
        expect(received).toBe(error);
    });

    it('should get and set current handler', () => {
        const context = createContext();
        expect(context.currentHandler()).toBeUndefined();
        const handler = {};
        context.currentHandler(handler);
        expect(context.currentHandler()).toBe(handler);
        expect(context.request.currentHandler).toBe(handler);
    });

    it('should create view engine', () => {
        app.getConfiguration().engines.push(
            { extension: 'test', type: 'test-engine' },
            { extension: 'invalid', type: 'invalid-engine' }
        );
        const engine = {};
        const modules = {
            'test-engine': { createInstance: jest.fn().mockReturnValue(engine) },
            'invalid-engine': {}
        };
        const getStrategy = app.getConfiguration().getStrategy;
        jest.spyOn(app.getConfiguration(), 'getStrategy').mockImplementation(function(type) {
            if (type === ModuleLoaderStrategy) {
                return { require: (id) => modules[id] };
            }
            return getStrategy.call(this, type);
        });
        const context = createContext();
        expect(context.engine('test')).toBe(engine);
        expect(modules['test-engine'].createInstance).toHaveBeenCalledWith(context);
        expect(context.engine('missing')).toBeUndefined();
        expect(() => context.engine('invalid')).toThrow('Invalid view engine module.');
    });

    it('should create and render ejs view engine', async () => {
        app.getConfiguration().engines.push({ extension: 'ejs', type: '@themost/web/engines/ejs' });
        const context = createContext();
        const engine = context.engine('ejs');
        expect(engine).toBeInstanceOf(EjsEngine);
        expect(engine.getContext()).toBe(context);
        const directory = mkdtempSync(join(tmpdir(), 'http-context-'));
        try {
            const file = join(directory, 'index.html.ejs');
            writeFileSync(file, '<p><%= model.name %></p>');
            const result = await new Promise((resolve, reject) => {
                engine.render(file, { name: 'test' }, (err, res) => err ? reject(err) : resolve(res));
            });
            expect(result).toBe('<p>test</p>');
        } finally {
            rmSync(directory, { recursive: true, force: true });
        }
    });

    it('should resolve application url', () => {
        const context = createContext();
        expect(context.resolveUrl('~/orders/index.html')).toBe('/orders/index.html');
        expect(context.resolveUrl('/orders/index.html')).toBe('/orders/index.html');
    });
});
