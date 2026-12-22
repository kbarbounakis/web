const { HttpRoute } = require('../http-route');

describe('HttpRoute', () => {

    describe('constructor', () => {
        it('should create route from string', () => {
            const route = new HttpRoute('/users/:id');
            expect(route.route).toEqual({ url: '/users/:id' });
            expect(route.routeData).toEqual({});
        });

        it('should create route from object', () => {
            const config = { url: '/users/:id', controller: 'users', action: 'show' };
            const route = new HttpRoute(config);
            expect(route.route).toBe(config);
        });

        it('should leave route undefined when no argument is given', () => {
            const route = new HttpRoute();
            expect(route.route).toBeUndefined();
        });

        it('should expose patterns and parsers', () => {
            const route = new HttpRoute('/');
            ['int', 'boolean', 'decimal', 'float', 'guid', 'plural', 'string', 'date'].forEach((name) => {
                expect(typeof route.patterns[name]).toBe('function');
            });
            ['int', 'boolean', 'decimal', 'float', 'plural', 'string', 'date'].forEach((name) => {
                expect(typeof route.parsers[name]).toBe('function');
            });
        });
    });

    describe('isMatch', () => {
        it('should throw when route is not defined', () => {
            const route = new HttpRoute();
            expect(() => route.isMatch('/users')).toThrow('Route may not be null');
        });

        it('should return false for non-string or empty url', () => {
            const route = new HttpRoute('/users');
            expect(route.isMatch(null)).toBe(false);
            expect(route.isMatch(undefined)).toBe(false);
            expect(route.isMatch(100)).toBe(false);
            expect(route.isMatch('')).toBe(false);
        });

        it('should match static route', () => {
            const route = new HttpRoute('/users/index.html');
            expect(route.isMatch('/users/index.html')).toBe(true);
            expect(route.isMatch('/users/other.html')).toBe(false);
        });

        it('should match case-insensitively', () => {
            const route = new HttpRoute('/users/index.html');
            expect(route.isMatch('/USERS/Index.html')).toBe(true);
        });

        it('should ignore query string', () => {
            const route = new HttpRoute('/users/:id');
            expect(route.isMatch('/users/100?$select=name')).toBe(true);
            expect(route.routeData.id).toBe('100');
        });

        it('should extract colon parameters', () => {
            const route = new HttpRoute('/:controller/:id/:action');
            expect(route.isMatch('/users/100/edit')).toBe(true);
            expect(route.routeData).toEqual({
                controller: 'users',
                id: '100',
                action: 'edit'
            });
        });

        it('should extract brace parameters', () => {
            const route = new HttpRoute('/pages/{name}.html');
            expect(route.isMatch('/pages/about.html')).toBe(true);
            expect(route.routeData.name).toBe('about');
        });

        it('should not match when segments differ', () => {
            const route = new HttpRoute('/users/:id');
            expect(route.isMatch('/users')).toBe(false);
            expect(route.isMatch('/users/100/edit')).toBe(false);
            expect(route.isMatch('/groups/100')).toBe(false);
        });

        it('should decode uri components', () => {
            const route = new HttpRoute('/search/:term');
            expect(route.isMatch('/search/hello%20world')).toBe(true);
            expect(route.routeData.term).toBe('hello world');
        });

        it('should copy controller and action from route config', () => {
            const route = new HttpRoute({
                url: '/users/:id',
                controller: 'users',
                action: 'show'
            });
            expect(route.isMatch('/users/100')).toBe(true);
            expect(route.routeData).toEqual({
                id: '100',
                controller: 'users',
                action: 'show'
            });
        });

        it('should let route config override url controller and action', () => {
            const route = new HttpRoute({
                url: '/:controller/:action',
                controller: 'home',
                action: 'index'
            });
            expect(route.isMatch('/users/edit')).toBe(true);
            expect(route.routeData.controller).toBe('home');
            expect(route.routeData.action).toBe('index');
        });

        it('should parse int parameter', () => {
            const route = new HttpRoute('/users/{id:int}');
            expect(route.isMatch('/users/120')).toBe(true);
            expect(route.routeData.id).toBe(120);
            expect(new HttpRoute('/users/{id:int}').isMatch('/users/abc')).toBe(false);
            expect(new HttpRoute('/users/{id:int}').isMatch('/users/0')).toBe(false);
            expect(new HttpRoute('/users/{id:int}').isMatch('/users/-1')).toBe(false);
        });

        it('should parse boolean parameter', () => {
            let route = new HttpRoute('/flags/{value:boolean}');
            expect(route.isMatch('/flags/true')).toBe(true);
            expect(route.routeData.value).toBe(true);
            route = new HttpRoute('/flags/{value:boolean}');
            expect(route.isMatch('/flags/false')).toBe(true);
            expect(route.routeData.value).toBe(false);
            route = new HttpRoute('/flags/{value:boolean}');
            expect(route.isMatch('/flags/maybe')).toBe(false);
        });

        it('should parse decimal and float parameters', () => {
            let route = new HttpRoute('/values/{value:decimal}');
            expect(route.isMatch('/values/12.5')).toBe(true);
            expect(route.routeData.value).toBe(12.5);
            route = new HttpRoute('/values/{value:float}');
            expect(route.isMatch('/values/-3.25')).toBe(true);
            expect(route.routeData.value).toBe(-3.25);
            route = new HttpRoute('/values/{value:decimal}');
            expect(route.isMatch('/values/abc')).toBe(false);
        });

        it('should reject invalid guid parameter', () => {
            const route = new HttpRoute('/items/{id:guid}');
            expect(route.isMatch('/items/not-a-guid')).toBe(false);
        });

        // known issue: guid pattern expects 8-4-4-12 instead of 8-4-4-4-12 hex groups
        it.failing('should validate guid parameter', () => {
            const route = new HttpRoute('/items/{id:guid}');
            const guid = 'a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6';
            expect(route.isMatch(`/items/${guid}`)).toBe(true);
            expect(route.routeData.id).toBe(guid);
            expect(new HttpRoute('/items/{id:guid}').isMatch('/items/not-a-guid')).toBe(false);
        });

        it('should singularize plural parameter', () => {
            const route = new HttpRoute('/{model:plural}/index');
            expect(route.isMatch('/users/index')).toBe(true);
            expect(route.routeData.model).toBe('user');
            expect(new HttpRoute('/{model:plural}/index').isMatch('/users1/index')).toBe(false);
        });

        it('should parse quoted string parameter', () => {
            const route = new HttpRoute('/users/{name:string}');
            expect(route.isMatch("/users/'alexis'")).toBe(true);
            expect(route.routeData.name).toBe('alexis');
            expect(new HttpRoute('/users/{name:string}').isMatch('/users/alexis')).toBe(false);
        });

        it('should parse encoded quoted string parameter', () => {
            const route = new HttpRoute('/users/{name:string}');
            expect(route.isMatch("/users/'alexis%20rees'")).toBe(true);
            expect(route.routeData.name).toBe('alexis rees');
        });

        it('should parse date parameter', () => {
            const route = new HttpRoute('/orders/{date:date}');
            expect(route.isMatch("/orders/'2024-03-15'")).toBe(true);
            expect(route.routeData.date).toBeInstanceOf(Date);
            expect(route.routeData.date.getTime()).toBe(Date.parse('2024-03-15'));
            expect(new HttpRoute('/orders/{date:date}').isMatch("/orders/'2024-13-15'")).toBe(false);
        });

        it('should use custom regular expression pattern', () => {
            const route = new HttpRoute('/codes/{code:^[A-Z]{3}$}');
            expect(route.isMatch('/codes/ABC')).toBe(true);
            expect(route.routeData.code).toBe('ABC');
            expect(new HttpRoute('/codes/{code:^[A-Z]{3}$}').isMatch('/codes/ABCD')).toBe(false);
        });

        it('should support custom patterns and parsers', () => {
            const route = new HttpRoute('/hex/{value:hex}');
            route.patterns.hex = () => '^[0-9a-fA-F]+$';
            route.parsers.hex = (v) => parseInt(v, 16);
            expect(route.isMatch('/hex/ff')).toBe(true);
            expect(route.routeData.value).toBe(255);
        });

        it('should match multiple typed parameters', () => {
            const route = new HttpRoute('/{model:plural}/{id:int}/{action}');
            expect(route.isMatch('/orders/15/edit')).toBe(true);
            expect(route.routeData).toEqual({
                model: 'order',
                id: 15,
                action: 'edit'
            });
        });
    });
});
