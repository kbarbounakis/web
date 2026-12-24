const { resolve } = require('path');
const { HttpApplication, LocalizationStrategy, DefaultLocalizationStrategy, I18nLocalizationStrategy } = require('@themost/web');
const { AbstractClassError } = require('@themost/common');
const { finalizeAppAsync } = require('./TestUtils');

describe('LocalizationStrategy', () => {
    /**
     * @type {import('@themost/web').HttpApplication}
     */
    let app;
    beforeAll(async () => {
        app = new HttpApplication(resolve(__dirname, 'app1'));
        // prevent i18n from writing missing keys back to spec/app1/i18n/*.json
        app.getConfiguration().setSourceAt('settings/i18n/updateFiles', false);
        app.getConfiguration().setSourceAt('settings/i18n/syncFiles', false);
    });
    afterAll(async () => {
        await finalizeAppAsync(app);
    });

    it('should not instantiate abstract LocalizationStrategy', () => {
        expect(() => new LocalizationStrategy(app)).toThrow(AbstractClassError);
    });

    it('should use DefaultLocalizationStrategy by default', () => {
        const localization = app.getLocalizationStrategy();
        expect(localization).toBeInstanceOf(DefaultLocalizationStrategy);
    });

    describe('DefaultLocalizationStrategy', () => {
        /**
         * @type {DefaultLocalizationStrategy}
         */
        let localization;
        beforeEach(() => {
            localization = new DefaultLocalizationStrategy(app);
        });

        it('should get default cultures', () => {
            expect(localization.getCultures()).toEqual(['en-us']);
            expect(localization.getDefaultCulture()).toBe('en-us');
            expect(localization.hasCulture('en-us')).toBe(true);
            expect(localization.hasCulture('el-gr')).toBe(false);
        });

        it('should resolve locale path', () => {
            expect(localization.resolveLocalePath('en-us')).toBe(
                resolve(__dirname, 'app1', 'locales', 'global.en-us.json')
            );
        });

        it('should return the given string when localization data is missing', () => {
            expect(localization.getLocaleString('en-us', 'Hello')).toBe('Hello');
        });

        it('should set and get locale string', () => {
            localization.setLocaleString('en-us', {
                'Hello': 'Hello World',
                'Hello %s': 'Hi %s'
            });
            expect(localization.getLocaleString('en-us', 'Hello')).toBe('Hello World');
            expect(localization.getLocaleString('en-us', 'Hello %s', 'John')).toBe('Hi John');
            expect(localization.getLocaleString('en-us', 'Missing key')).toBe('Missing key');
        });

        it('should merge or replace locale data', () => {
            localization.setLocaleString('en-us', { 'Hello': 'Hello World' });
            localization.setLocaleString('en-us', { 'Bye': 'Goodbye' });
            expect(localization.getLocaleString('en-us', 'Hello')).toBe('Hello World');
            expect(localization.getLocaleString('en-us', 'Bye')).toBe('Goodbye');
            localization.setLocaleString('en-us', { 'Bye': 'See you' }, false);
            expect(localization.getLocaleString('en-us', 'Hello')).toBe('Hello');
            expect(localization.getLocaleString('en-us', 'Bye')).toBe('See you');
        });

        it('should throw when setting data for an unknown locale', () => {
            expect(() => localization.setLocaleString('el-gr', { 'Hello': 'Γεια' })).toThrow();
        });

        it('should use cultures from application settings', () => {
            const configuration = app.getConfiguration();
            const previous = configuration.getSourceAt('settings/localization');
            try {
                configuration.setSourceAt('settings/localization', {
                    cultures: ['en-us', 'el-gr'],
                    default: 'el-gr'
                });
                const strategy = new DefaultLocalizationStrategy(app);
                expect(strategy.getCultures()).toEqual(['en-us', 'el-gr']);
                expect(strategy.getDefaultCulture()).toBe('el-gr');
                expect(strategy.hasCulture('el-gr')).toBe(true);
            } finally {
                if (typeof previous === 'undefined') {
                    delete configuration.settings.localization;
                } else {
                    configuration.setSourceAt('settings/localization', previous);
                }
            }
        });

        it('should use defaults when localization settings are null or undefined', () => {
            const configuration = app.getConfiguration();
            try {
                for (const value of [null, undefined]) {
                    configuration.settings.localization = value;
                    const strategy = new DefaultLocalizationStrategy(app);
                    expect(strategy.getCultures()).toEqual(['en-us']);
                    expect(strategy.getDefaultCulture()).toBe('en-us');
                }
            } finally {
                delete configuration.settings.localization;
            }
        });
    });

    describe('I18nLocalizationStrategy', () => {
        /**
         * @type {I18nLocalizationStrategy}
         */
        let localization;
        beforeAll(() => {
            localization = new I18nLocalizationStrategy(app);
        });

        it('should get cultures from i18n settings', () => {
            expect(localization.getCultures()).toEqual(['en']);
            expect(localization.getDefaultCulture()).toBe('en');
            expect(localization.hasCulture('en')).toBe(true);
        });

        it('should resolve locale path', () => {
            expect(localization.resolveLocalePath('en-us')).toBe(
                resolve(__dirname, 'app1', 'i18n', 'en.json')
            );
            expect(() => localization.resolveLocalePath(null)).toThrow();
        });

        it('should get locale string from i18n catalog', () => {
            expect(localization.getLocaleString('en', 'Hello')).toBe('Hello');
        });

        it('should set and get locale string', () => {
            localization.setLocaleString('en', {
                'Welcome': 'Welcome to the app',
                'Welcome %s': 'Welcome %s'
            });
            expect(localization.getLocaleString('en', 'Welcome')).toBe('Welcome to the app');
            expect(localization.getLocaleString('en', 'Welcome %s', 'John')).toBe('Welcome John');
        });
    });
});
