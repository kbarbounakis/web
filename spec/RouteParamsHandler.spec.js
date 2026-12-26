const { RouteParamsHandler } = require('@themost/web');
const util = require('util');

describe('RouteParamsHandler', () => {

    it('should create instance', () => {
        const handler = new RouteParamsHandler();
        expect(handler).toBeInstanceOf(RouteParamsHandler);
        expect(typeof handler.mapRequest).toBe('function');
    });

    it('should call callback without error when request is missing', async () => {
        const handler = new RouteParamsHandler();
        const mapRequestAsync = util.promisify(handler.mapRequest).bind(handler);
        // noinspection JSCheckFunctionSignatures
        await expect(mapRequestAsync({})).resolves.toBeUndefined();
    });

    it('should call callback without error when request.route is missing', async () => {
        const handler = new RouteParamsHandler();
        const mapRequestAsync = util.promisify(handler.mapRequest).bind(handler);
        const context = {
            request: {}
        };
        // noinspection JSCheckFunctionSignatures
        await expect(mapRequestAsync(context)).resolves.toBeUndefined();
    });

    it('should extend context.params with existing keys from route.params', async () => {
        const handler = new RouteParamsHandler();
        const mapRequestAsync = util.promisify(handler.mapRequest).bind(handler);
        const context = {
            request: {
                route: {
                    params: {
                        action: 'show',
                        extra: 'ignored'
                    }
                }
            },
            params: {
                action: 'index'
            }
        };
        // noinspection JSCheckFunctionSignatures
        await mapRequestAsync(context);
        expect(context.params.action).toEqual('show');
        // keys that do not already exist on context.params should not be added
        expect(Object.prototype.hasOwnProperty.call(context.params, 'extra')).toBe(false);
    });

    it('should initialize context.params when missing', async () => {
        const handler = new RouteParamsHandler();
        const mapRequestAsync = util.promisify(handler.mapRequest).bind(handler);
        const context = {
            request: {
                route: {
                    params: {
                        action: 'show'
                    }
                }
            }
        };
        // noinspection JSCheckFunctionSignatures
        await mapRequestAsync(context);
        expect(context.params).toEqual({});
    });

    it('should leave context.params untouched when route.params is not an object', async () => {
        const handler = new RouteParamsHandler();
        const mapRequestAsync = util.promisify(handler.mapRequest).bind(handler);
        const context = {
            request: {
                route: {}
            },
            params: {
                action: 'index'
            }
        };
        // noinspection JSCheckFunctionSignatures
        await mapRequestAsync(context);
        expect(context.params).toEqual({ action: 'index' });
    });

    it('should pass error to callback on failure', () => {
        const handler = new RouteParamsHandler();
        const context = {
            get request() {
                throw new Error('Unexpected error');
            }
        };
        const callback = jest.fn();
        // noinspection JSCheckFunctionSignatures
        handler.mapRequest(context, callback);
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback.mock.calls[0][0]).toBeInstanceOf(Error);
    });
});
