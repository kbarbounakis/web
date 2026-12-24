const { HttpApplication, ServicesConfiguration } = require('@themost/web');
const path = require('path');
const { finalizeAppAsync } = require('./TestUtils');
const { TestService, TestStrategy } = require('./app1/services/test-service');
const DefaultService = require('./app1/services/default-service');

describe('ServicesConfiguration', () => {
    /**
     * @type {HttpApplication}
     */
    let app;
    beforeEach(() => {
        app = new HttpApplication(path.resolve(__dirname, 'app1'));
    });
    afterEach(async () => {
        await finalizeAppAsync(app);
    });

    it('should register service by type', () => {
        app.getConfiguration().setSourceAt('services', [
            { serviceType: './services/test-service#TestService' }
        ]);
        ServicesConfiguration.config(app);
        const service = app.getService(TestService);
        expect(service).toBeInstanceOf(TestService);
        expect(service.getMessage()).toBe('Hello from TestService');
    });

    it('should register service with strategy', () => {
        app.getConfiguration().setSourceAt('services', [
            { serviceType: './services/test-service#TestService', strategyType: './services/test-service#TestStrategy' }
        ]);
        ServicesConfiguration.config(app);
        const service = app.getService(TestService);
        expect(service).toBeInstanceOf(TestStrategy);
        expect(service.getMessage()).toBe('Hello from TestStrategy');
    });

    it('should register service exported as module', () => {
        app.getConfiguration().setSourceAt('services', [
            { serviceType: './services/default-service' }
        ]);
        ServicesConfiguration.config(app);
        expect(app.getService(DefaultService)).toBeInstanceOf(DefaultService);
    });

    it('should throw for empty service type', () => {
        app.getConfiguration().setSourceAt('services', [
            { strategyType: './services/test-service#TestStrategy' }
        ]);
        expect(() => ServicesConfiguration.config(app)).toThrow('Invalid configuration. Service type cannot be empty at this context.');
    });

    it('should ignore missing services section', () => {
        app.getConfiguration().setSourceAt('services', null);
        expect(() => ServicesConfiguration.config(app)).not.toThrow();
    });
});
