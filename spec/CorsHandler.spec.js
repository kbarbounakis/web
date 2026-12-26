const {HttpApplication, CorsHandler} = require('@themost/web');
const path = require('path');
const express = require('express');
const request = require('supertest');
const {finalizeAppAsync} = require('./TestUtils');

const ORIGIN = 'https://example.com';

class TestApplication extends HttpApplication {
    constructor() {
        super(path.resolve(__dirname, 'app1'));
        // cors handler is not included in the default handlers
        this.handlers.push(new CorsHandler());
    }
}

describe('CorsHandler', () => {
    /**
     * @type {express.Application}
     */
    let app;
    beforeAll(() => {
        app = express();
        const service = new TestApplication();
        app.set(HttpApplication.name, service);
        app.use(service.runtime());
    });
    afterAll(async () => {
        const service = app.get(HttpApplication.name);
        await finalizeAppAsync(service);
    });

    it('should create instance', () => {
        const handler = new CorsHandler();
        expect(handler).toBeInstanceOf(CorsHandler);
        expect(typeof handler.postMapRequest).toBe('function');
    });

    it('should set headers and continue processing request', async () => {
        const response = await request(app).get('/')
            .set('Accept', 'application/json')
            .set('Origin', ORIGIN);
        expect(response.status).toBe(200);
        expect(response.headers['access-control-allow-origin']).toBe('*');
        expect(response.body.message).toBe('Hello World');
    });

    it('should set headers for a request without origin', async () => {
        const response = await request(app).get('/')
            .set('Accept', 'application/json');
        expect(response.status).toBe(200);
        expect(response.headers['access-control-allow-origin']).toBe('*');
    });

    it('should set headers for a post request', async () => {
        const response = await request(app).post('/')
            .set('Accept', 'application/json')
            .set('Origin', ORIGIN)
            .send({
                message: 'Hello from client'
            });
        expect(response.status).toBe(200);
        expect(response.headers['access-control-allow-origin']).toBe('*');
        expect(response.body.data.message).toBe('Hello from client');
    });

    it('should handle preflight request', async () => {
        const response = await request(app).options('/')
            .set('Origin', ORIGIN)
            .set('Access-Control-Request-Method', 'PUT')
            .set('Access-Control-Request-Headers', 'content-type,authorization');
        expect(response.status).toBe(204);
        expect(response.text).toBeFalsy();
        expect(response.headers['access-control-allow-origin']).toBe('*');
        expect(response.headers['access-control-allow-headers']).toBe('content-type,authorization');
        const allowMethods = response.headers['access-control-allow-methods'].split(',').map((x) => x.trim());
        expect(allowMethods).toEqual(expect.arrayContaining(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']));
    });

    it('should pass handler error to callback', () => {
        const handler = new CorsHandler();
        const error = new Error('Origin is not allowed');
        handler.handler = (req, res, next) => next(error);
        const callback = jest.fn();
        // noinspection JSCheckFunctionSignatures
        handler.postMapRequest({ request: {}, response: {} }, callback);
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith(error);
    });
});
