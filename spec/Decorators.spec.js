const {HttpBadRequestError, HttpUnauthorizedError, ConfigurationBase} = require('@themost/common');
const {DataConfigurationStrategy, DataCacheStrategy} = require('@themost/data');
const {HttpConsumer} = require('../consumers');
const {
    DecoratorError,
    httpGet,
    httpAny,
    httpPost,
    httpPut,
    httpPatch,
    httpDelete,
    httpOptions,
    httpHead,
    httpAction,
    httpRoute,
    httpController,
    httpParamAlias,
    httpParam,
    httpAuthorize,
    defineDecorator,
    httpActionConsumer
} = require('../decorators');

/**
 * @type {ConfigurationBase}
 */
let configuration;

/**
 * Creates a minimal context object for running http consumers
 * @param {*=} params
 * @param {*=} user
 */
function createContext(params, user) {
    return {
        getConfiguration() {
            return configuration;
        },
        params: params || {},
        user: user,
        request: {
            url: '/test',
            method: 'GET'
        }
    };
}

describe('Decorators', () => {

    beforeAll(() => {
        configuration = new ConfigurationBase();
        configuration.useStrategy(DataConfigurationStrategy, DataConfigurationStrategy);
    });

    afterAll(async () => {
        // DataConfigurationStrategy registers DataCacheStrategy which must be finalized
        const dataCache = configuration.getStrategy(DataCacheStrategy);
        // noinspection JSUnresolvedReference
        if (dataCache && typeof dataCache.finalize === 'function') {
            // noinspection JSUnresolvedReference
            await dataCache.finalize();
        }
    });

    describe('DecoratorError', () => {
        it('should create error with default message', () => {
            const err = new DecoratorError();
            expect(err).toBeInstanceOf(Error);
            expect(err).toBeInstanceOf(DecoratorError);
            expect(err.name).toBe('DecoratorError');
            expect(err.message).toBe('Decorator is not valid on this declaration type.');
        });
        it('should create error with custom message', () => {
            const err = new DecoratorError('Custom message');
            expect(err.message).toBe('Custom message');
        });
    });

    describe('http method decorators', () => {
        it('should define http method attributes', () => {
            class TestController {
                @httpGet()
                getMethod() { return null; }
                @httpPost()
                postMethod() { return null; }
                @httpPut()
                putMethod() { return null; }
                @httpPatch()
                patchMethod() { return null; }
                @httpDelete()
                deleteMethod() { return null; }
                @httpOptions()
                optionsMethod() { return null; }
                @httpHead()
                headMethod() { return null; }
            }
            const proto = TestController.prototype;
            expect(proto.getMethod.httpGet).toBe(true);
            expect(proto.postMethod.httpPost).toBe(true);
            expect(proto.putMethod.httpPut).toBe(true);
            expect(proto.patchMethod.httpPatch).toBe(true);
            expect(proto.deleteMethod.httpDelete).toBe(true);
            expect(proto.optionsMethod.httpOptions).toBe(true);
            expect(proto.headMethod.httpHead).toBe(true);
            // other methods should not be defined
            expect(proto.getMethod.httpPost).toBeUndefined();
            expect(proto.postMethod.httpGet).toBeUndefined();
        });

        it('should combine http method decorators', () => {
            class TestController {
                @httpGet()
                @httpPost()
                method() { return null; }
            }
            const method = TestController.prototype.method;
            expect(method.httpGet).toBe(true);
            expect(method.httpPost).toBe(true);
            expect(method.httpPut).toBeUndefined();
        });

        it('should define all http methods with httpAny', () => {
            class TestController {
                @httpAny()
                method() { return null; }
            }
            const method = TestController.prototype.method;
            expect(method.httpGet).toBe(true);
            expect(method.httpPost).toBe(true);
            expect(method.httpPut).toBe(true);
            expect(method.httpDelete).toBe(true);
            expect(method.httpOptions).toBe(true);
            expect(method.httpHead).toBe(true);
        });

        it('should ignore non-function descriptors', () => {
            const descriptor = { value: 'not a function' };
            expect(httpGet()({}, 'prop', descriptor)).toBe(descriptor);
            expect(httpAny()({}, 'prop', descriptor)).toBe(descriptor);
        });
    });

    describe('httpController', () => {
        it('should define controller name', () => {
            @httpController('test')
            class TestController {
            }
            expect(TestController.httpController).toBe(true);
            expect(TestController.httpControllerName).toBe('test');
        });
        it('should define controller without name', () => {
            @httpController()
            class TestController {
            }
            expect(TestController.httpController).toBe(true);
            expect(TestController.httpControllerName).toBeUndefined();
        });
    });

    describe('httpAction', () => {
        it('should define action name', () => {
            class TestController {
                @httpGet()
                @httpAction('index')
                getIndex() { return null; }
            }
            expect(TestController.prototype.getIndex.httpAction).toBe('index');
        });
        it('should throw if name is not a string', () => {
            expect(() => httpAction()).toThrow(TypeError);
            // noinspection JSCheckFunctionSignatures
            expect(() => httpAction(1)).toThrow(TypeError);
        });
        it('should throw on non-function descriptor', () => {
            expect(() => httpAction('index')({}, 'prop', { value: 1 })).toThrow(Error);
        });
    });

    describe('httpParamAlias', () => {
        it('should define parameter aliases', () => {
            class TestController {
                @httpParamAlias('id', '$id')
                @httpParamAlias('name', '$name')
                getItem(id, name) { return { id, name }; }
            }
            expect(TestController.prototype.getItem.httpParamAlias).toEqual({
                id: '$id',
                name: '$name'
            });
        });
        it('should throw on invalid arguments', () => {
            expect(() => httpParamAlias(1, 'alias')).toThrow(TypeError);
            expect(() => httpParamAlias('name', 1)).toThrow(TypeError);
        });
        it('should throw on non-function descriptor', () => {
            expect(() => httpParamAlias('id', '$id')({}, 'prop', { value: 1 })).toThrow(Error);
        });
    });

    describe('httpParam', () => {
        it('should throw on invalid options', () => {
            // noinspection JSCheckFunctionSignatures
            expect(() => httpParam()).toThrow(TypeError);
            // noinspection JSCheckFunctionSignatures
            expect(() => httpParam('id')).toThrow(TypeError);
            // noinspection JSCheckFunctionSignatures
            expect(() => httpParam({})).toThrow(TypeError);
        });

        it('should throw on non-function descriptor', () => {
            expect(() => httpParam({ name: 'id' })({}, 'prop', { value: 1 })).toThrow(Error);
        });

        it('should define http params with default type', () => {
            class TestController {
                @httpParam({ name: 'id', type: 'Integer' })
                @httpParam({ name: 'name' })
                getItem(id, name) { return { id, name }; }
            }
            const method = TestController.prototype.getItem;
            expect(method.httpParams.id).toEqual({ name: 'id', type: 'Integer' });
            expect(method.httpParams.name).toEqual({ name: 'name', type: 'Text' });
            expect(method.httpParam).toBeInstanceOf(HttpConsumer);
        });

        it('should validate required param', async () => {
            class TestController {
                @httpParam({ name: 'name', required: true })
                getItem(name) { return name; }
            }
            const consumer = TestController.prototype.getItem.httpParam;
            await expect(consumer.run(createContext({ name: 'test' }))).resolves.toBeUndefined();
            await expect(consumer.run(createContext({}))).rejects.toBeInstanceOf(HttpBadRequestError);
        });

        it('should validate param type', async () => {
            class TestController {
                @httpParam({ name: 'id', type: 'Integer' })
                getItem(id) { return id; }
            }
            const consumer = TestController.prototype.getItem.httpParam;
            await expect(consumer.run(createContext({ id: 100 }))).resolves.toBeUndefined();
            await expect(consumer.run(createContext({ id: 'abc' }))).rejects.toBeInstanceOf(HttpBadRequestError);
        });

        it('should validate param pattern', async () => {
            class TestController {
                @httpParam({ name: 'code', pattern: /^[A-Z]{3}$/ })
                getItem(code) { return code; }
            }
            const consumer = TestController.prototype.getItem.httpParam;
            await expect(consumer.run(createContext({ code: 'ABC' }))).resolves.toBeUndefined();
            await expect(consumer.run(createContext({ code: 'abc1' }))).rejects.toBeInstanceOf(HttpBadRequestError);
        });

        it('should validate param min and max length', async () => {
            class TestController {
                @httpParam({ name: 'name', minLength: 3, maxLength: 5 })
                getItem(name) { return name; }
            }
            const consumer = TestController.prototype.getItem.httpParam;
            await expect(consumer.run(createContext({ name: 'abcd' }))).resolves.toBeUndefined();
            await expect(consumer.run(createContext({ name: 'ab' }))).rejects.toBeInstanceOf(HttpBadRequestError);
            // noinspection SpellCheckingInspection
            await expect(consumer.run(createContext({ name: 'abcdef' }))).rejects.toBeInstanceOf(HttpBadRequestError);
        });

        it('should validate param min value', async () => {
            class TestController {
                @httpParam({ name: 'value', type: 'Integer', minValue: 10 })
                getItem(value) { return value; }
            }
            const consumer = TestController.prototype.getItem.httpParam;
            await expect(consumer.run(createContext({ value: 15 }))).resolves.toBeUndefined();
            await expect(consumer.run(createContext({ value: 5 }))).rejects.toBeInstanceOf(HttpBadRequestError);
        });

        it('should validate param max value', async () => {
            class TestController {
                @httpParam({ name: 'value', type: 'Integer', maxValue: 10 })
                getItem(value) { return value; }
            }
            const consumer = TestController.prototype.getItem.httpParam;
            await expect(consumer.run(createContext({ value: 5 }))).resolves.toBeUndefined();
            await expect(consumer.run(createContext({ value: 15 }))).rejects.toBeInstanceOf(HttpBadRequestError);
        });

        it('should use custom validation message', async () => {
            class TestController {
                @httpParam({ name: 'name', required: true, message: 'Name is required' })
                getItem(name) { return name; }
            }
            const consumer = TestController.prototype.getItem.httpParam;
            await expect(consumer.run(createContext({}))).rejects.toMatchObject({
                message: 'Bad request parameter',
                innerMessage: 'Name is required'
            });
        });

        it('should use context.getParam() if available', async () => {
            class TestController {
                @httpParam({ name: 'name', required: true })
                getItem(name) { return name; }
            }
            const consumer = TestController.prototype.getItem.httpParam;
            const context = createContext({});
            const getParam = jest.fn(() => 'test');
            context.getParam = getParam;
            await expect(consumer.run(context)).resolves.toBeUndefined();
            // noinspection JSCheckFunctionSignatures
            expect(getParam).toHaveBeenCalledWith('name');
        });
    });

    describe('httpAuthorize', () => {
        it('should define authorize consumer', async () => {
            class TestController {
                @httpAuthorize()
                getItem() { return null; }
            }
            const consumer = TestController.prototype.getItem.authorize;
            expect(consumer).toBeInstanceOf(HttpConsumer);
            await expect(consumer.run(createContext({}, { name: 'user1' }))).resolves.toBeUndefined();
            await expect(consumer.run(createContext({}, { name: 'anonymous' }))).rejects.toBeInstanceOf(HttpUnauthorizedError);
            await expect(consumer.run(createContext({}))).rejects.toBeInstanceOf(HttpUnauthorizedError);
        });
        it('should not define authorize consumer when false', () => {
            class TestController {
                @httpAuthorize(false)
                getItem() { return null; }
            }
            expect(TestController.prototype.getItem.authorize).toBeUndefined();
        });
        it('should throw on non-function descriptor', () => {
            expect(() => httpAuthorize()({}, 'prop', { value: 1 })).toThrow(Error);
        });
    });

    describe('httpActionConsumer', () => {
        it('should define consumer from function', async () => {
            const fn = jest.fn(() => Promise.resolve());
            class TestController {
                @httpActionConsumer('customConsumer', fn)
                getItem() { return null; }
            }
            const consumer = TestController.prototype.getItem.customConsumer;
            expect(consumer).toBeInstanceOf(HttpConsumer);
            const context = createContext();
            await consumer.run(context);
            expect(fn).toHaveBeenCalledTimes(1);
        });
        it('should define consumer from HttpConsumer instance', () => {
            const instance = new HttpConsumer(() => Promise.resolve());
            class TestController {
                @httpActionConsumer('customConsumer', instance)
                getItem() { return null; }
            }
            expect(TestController.prototype.getItem.customConsumer).toBe(instance);
        });
        it('should throw on invalid consumer', () => {
            // noinspection JSCheckFunctionSignatures
            expect(() => httpActionConsumer('customConsumer', 'invalid')({}, 'getItem', { value: function() {} })).toThrow(Error);
        });
        it('should throw on non-function descriptor', () => {
            expect(() => httpActionConsumer('customConsumer', () => {})({}, 'prop', { value: 1 })).toThrow(Error);
        });
    });

    describe('httpRoute', () => {
        it('should define route', () => {
            @httpController('items')
            class TestController {
                @httpGet()
                @httpAction('index')
                @httpRoute('/items', 'json', 2)
                getItems() { return null; }
            }
            const method = TestController.prototype.getItems;
            expect(method.httpRouteIndex).toBe(2);
            const route = method.httpRoute;
            expect(route.url).toBe('/items');
            expect(route.action).toBe('index');
            expect(route.format).toBe('json');
            expect(route.allow).toBe('GET,HEAD,OPTIONS');
            // httpHead and httpOptions should be set by route getter
            expect(method.httpHead).toBe(true);
            expect(method.httpOptions).toBe(true);
        });
        it('should use default route index', () => {
            class TestController {
                @httpPost()
                @httpAction('create')
                @httpRoute('/items')
                postItems() { return null; }
            }
            const method = TestController.prototype.postItems;
            expect(method.httpRouteIndex).toBe(0);
            expect(method.httpRoute.allow).toBe('HEAD,OPTIONS,POST');
        });
        it('should use controller name of target', () => {
            const target = { httpControllerName: 'items' };
            const descriptor = { value: function getItems() {} };
            httpRoute('/items')(target, 'getItems', descriptor);
            expect(descriptor.value.httpRoute.controller).toBe('items');
        });
    });

    describe('defineDecorator', () => {
        it('should define decorator on prototype', () => {
            class TestController {
                getItem() { return null; }
            }
            defineDecorator(TestController.prototype, 'getItem', httpGet());
            defineDecorator(TestController.prototype, 'getItem', httpAction('item'));
            expect(TestController.prototype.getItem.httpGet).toBe(true);
            expect(TestController.prototype.getItem.httpAction).toBe('item');
        });
        it('should be available as Object.defineDecorator', () => {
            expect(typeof Object.defineDecorator).toBe('function');
        });
        it('should throw on invalid arguments', () => {
            // note: typeof null === 'object' so null passes prototype validation
            expect(() => defineDecorator(null, 'getItem', httpGet())).toThrow(TypeError);
            expect(() => defineDecorator('proto', 'getItem', httpGet())).toThrow(DecoratorError);
            // noinspection JSCheckFunctionSignatures
            expect(() => defineDecorator({}, 1, httpGet())).toThrow(DecoratorError);
            expect(() => defineDecorator({}, 'getItem', null)).toThrow(DecoratorError);
        });
    });
});
