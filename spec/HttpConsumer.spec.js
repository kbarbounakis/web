const {HttpConsumer} = require('../consumers');

describe('HttpConsumer', () => {

    it('should throw if callable is not a function', () => {
        expect(() => new HttpConsumer()).toThrow(TypeError);
        expect(() => new HttpConsumer('not a function')).toThrow('Consumer must be a function');
    });

    it('should create instance with callable and params', () => {
        const callable = () => Promise.resolve();
        const params = { name: 'test' };
        const consumer = new HttpConsumer(callable, params);
        expect(consumer.callable).toBe(callable);
        expect(consumer.params).toBe(params);
    });

    it('should run callable using context as this', async () => {
        const context = { request: { url: '/hello' } };
        const consumer = new HttpConsumer(function () {
            return Promise.resolve(this.request.url);
        });
        await expect(consumer.run(context)).resolves.toBe('/hello');
    });

    it('should pass context and extra arguments to callable', () => {
        const context = {};
        const callable = jest.fn().mockReturnValue('ok');
        const consumer = new HttpConsumer(callable);
        const result = consumer.run(context, 1, 'two');
        expect(result).toBe('ok');
        expect(callable).toHaveBeenCalledWith(context, 1, 'two');
        expect(callable.mock.contexts[0]).toBe(context);
    });
});
