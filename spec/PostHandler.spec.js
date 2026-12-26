const {HttpApplication} = require('@themost/web');
const path = require('path');
const express = require('express');
const request = require('supertest');
const {finalizeAppAsync} = require('./TestUtils');
const {PostHandler} = require('../src/handlers/post');

class TestApplication extends HttpApplication {
    constructor() {
        super(path.resolve(__dirname, 'app1'));
    }
}

describe('PostHandler', () => {
    /**
     * @type {express.Application}
     */
    let app;
    beforeAll(() => {
        // runs before all tests in this block
        app = express();
        const service = new TestApplication();
        app.set(HttpApplication.name, service);
        app.use(service.runtime());
    });
    afterAll(async () => {
        const service = app.get(HttpApplication.name)
        await finalizeAppAsync(service);
    });
    it('should handle json', async () => {
        const response = await request(app).post('/').set(
            'Accept', 'application/json'
        ).send({
            message: 'Hello from client'
        })
        expect(response.status).toBe(200);
        const body = response.body;
        expect(body.data).toBeTruthy();
        expect(body.data.message).toEqual('Hello from client');
    });

    it('should handle application\/x-www-form-urlencoded request', async () => {
        const response = await request(app).post('/form').set(
            'Accept', 'application/json'
        ).type('application/x-www-form-urlencoded').send({
            message: 'Form from client'
        });
        expect(response.status).toBe(200);
        const body = response.body;
        expect(body.data).toBeTruthy();
        expect(body.data.message).toEqual('Form from client');
    });

    it('should handle multipart-form request', async () => {
        const response = await request(app).post('/form').set(
            'Accept', 'application/json'
        ).field('message', 'Form message').field('sender', 'client');
        expect(response.status).toBe(200);
        const body = response.body;
        expect(body.data).toBeTruthy();
        expect(body.data.message).toEqual('Form message');
    });

    it('should handle multipart-form request with files', async () => {
        const response = await request(app).post('/upload').set(
            'Accept', 'application/json'
        ).field('attachmentType', 'applicationForm')
            .attach('attachment', path.resolve(__dirname, 'files/lorem-ipsum.pdf'), {
                filename: 'form.pdf',
                contentType: 'application/pdf'
            });
        expect(response.status).toBe(200);
        const body = response.body;
        expect(body.attachmentType).toEqual('applicationForm');
        expect(body.attachment.originalFilename).toEqual('form.pdf');
    });
});

describe('PostHandler.beginRequest', () => {
    /**
     * @type {PostHandler}
     */
    let handler;
    beforeEach(() => {
        handler = new PostHandler();
    });

    it('should call back immediately when request has no socket', () => {
        const context = {
            params: {},
            request: {
                headers: {
                    'content-type': 'application/x-www-form-urlencoded'
                }
            }
        };
        const callback = jest.fn();
        handler.beginRequest(context, callback);
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith();
        expect(context.params).toEqual({});
    });

    it('should call back without parsing when content-type is not form-urlencoded', () => {
        const context = {
            params: {},
            request: {
                socket: {},
                headers: {
                    'content-type': 'application/json'
                }
            }
        };
        const callback = jest.fn();
        handler.beginRequest(context, callback);
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith();
        expect(context.params).toEqual({});
    });

    it('should call back without parsing when request has no content-type header', () => {
        const context = {
            params: {},
            request: {
                socket: {},
                headers: {}
            }
        };
        const callback = jest.fn();
        handler.beginRequest(context, callback);
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith();
        expect(context.params).toEqual({});
    });

    it('should parse form-urlencoded body and extend context.params', async () => {
        // use a lightweight express app that only exercises PostHandler via a raw request stream
        const testApp = express();
        testApp.use((req, res) => {
            const context = {
                params: { message: 'already set' },
                request: req
            };
            handler.beginRequest(context, (err) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }
                return res.status(200).json({ params: context.params });
            });
        });
        const res = await request(testApp).post('/').type('application/x-www-form-urlencoded').send({
            message: 'from form',
            sender: 'client'
        });
        expect(res.status).toBe(200);
        // existing context.params value should be preserved
        expect(res.body.params.message).toEqual('already set');
        // new keys coming from the form body should be added
        expect(res.body.params.sender).toEqual('client');
    });

    it('should call back with an error when form parsing fails', () => {
        let IsolatedPostHandler;
        jest.isolateModules(() => {
            jest.doMock('formidable', () => ({
                IncomingForm: jest.fn().mockImplementation(() => ({
                    parse: (req, cb) => cb(new Error('Invalid form data'))
                }))
            }));
            IsolatedPostHandler = require('../src/handlers/post').PostHandler;
        });
        const isolatedHandler = new IsolatedPostHandler();
        const context = {
            params: {},
            request: {
                socket: {},
                headers: {
                    'content-type': 'application/x-www-form-urlencoded'
                }
            }
        };
        const callback = jest.fn();
        isolatedHandler.beginRequest(context, callback);
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback.mock.calls[0][0]).toBeInstanceOf(Error);
    });
});
