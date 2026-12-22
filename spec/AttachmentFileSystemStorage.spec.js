const path = require('path');
const fs = require('fs');
const os = require('os');
const { Base26Number, FileNotFoundError, RandomUtils } = require('@themost/common');
const { DataConfigurationStrategy } = require('@themost/data');
const { HttpApplication } = require('../index');
const { FileStorage, AttachmentFileSystemStorage } = require('../files');
const { finalizeAppAsync } = require('./TestUtils');

/**
 * Calls a callback-style method and returns a promise
 */
function call(target, method, ...args) {
    return new Promise((resolve, reject) => {
        target[method](...args, (err, result) => {
            if (err) {
                return reject(err);
            }
            return resolve(result);
        });
    });
}

describe('AttachmentFileSystemStorage', () => {
    /**
     * @type {HttpApplication}
     */
    let app;
    /**
     * @type {import('../context').HttpContext}
     */
    let context;
    /**
     * @type {string}
     */
    let tmpDir;
    /**
     * @type {string}
     */
    let root;
    /**
     * @type {AttachmentFileSystemStorage}
     */
    let storage;
    const sourceFile = path.resolve(__dirname, 'files/lorem-ipsum.pdf');
    // a unique prefix used to identify attachments created by this test run
    const prefix = `test-${RandomUtils.randomChars(8)}-`;

    beforeAll(() => {
        app = new HttpApplication(path.resolve(__dirname, 'app1'));
        // resolve the relative database path of the default adapter against the application directory
        const { adapters } = app.getConfiguration().getStrategy(DataConfigurationStrategy);
        const adapter = adapters.find((x) => x.default);
        adapter.options.database = app.mapExecutionPath(adapter.options.database);
    });

    afterAll(async () => {
        await finalizeAppAsync(app);
    });

    beforeEach(() => {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'themost-web-files-'));
        root = path.join(tmpDir, 'storage');
        storage = new AttachmentFileSystemStorage(root);
        storage.virtualPath = '/attachments';
        app.unattended((ctx) => {
            context = ctx;
        });
    });

    afterEach(async () => {
        // remove attachments created by this test
        const Attachments = context.model('Attachment').silent();
        const items = await Attachments.where('name').startsWith(prefix).select('id').getItems();
        if (items.length) {
            await Attachments.remove(items);
        }
        await new Promise((resolve) => context.finalize(() => resolve()));
        fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    it('should create instance', () => {
        expect(storage).toBeInstanceOf(FileStorage);
        expect(storage).toBeInstanceOf(AttachmentFileSystemStorage);
        expect(storage.root).toBe(root);
        expect(new AttachmentFileSystemStorage(root).virtualPath).toBeNull();
    });

    it('should create root directory on init', async () => {
        expect(fs.existsSync(root)).toBe(false);
        await call(storage, 'init');
        expect(fs.existsSync(root)).toBe(true);
        expect(storage._initialized).toBe(true);
        // second call should be a no-op
        await call(storage, 'ensure');
    });

    it('should use an existing root directory', async () => {
        fs.mkdirSync(root);
        await call(storage, 'ensure');
        expect(storage._initialized).toBe(true);
    });

    it('should fail to initialize without root', async () => {
        const emptyStorage = new AttachmentFileSystemStorage();
        await expect(call(emptyStorage, 'init')).rejects.toThrow('The file system storage root directory cannot be empty at this context.');
    });

    it('should save attachment with defaults', async () => {
        const item = {
            name: `${prefix}document.pdf`,
            contentType: 'application/pdf'
        };
        await call(storage, 'save', context, item);
        expect(item.id).toBeTruthy();
        expect(item.version).toBe(1);
        expect(item.published).toBe(false);
        expect(item.alternateName).toMatch(/^.{12}$/);
        expect(item.url).toBe(`/attachments/${item.alternateName}`);
        const saved = await context.model('Attachment').where('id').equal(item.id).silent().getItem();
        expect(saved).toBeTruthy();
        expect(saved.name).toBe(item.name);
        expect(saved.alternateName).toBe(item.alternateName);
        expect(saved.url).toBe(item.url);
    });

    it('should keep provided attributes on save', async () => {
        storage.virtualPath = '/attachments/';
        const alternateName = RandomUtils.randomChars(12);
        const item = {
            name: `${prefix}document.pdf`,
            contentType: 'application/pdf',
            alternateName,
            version: '3',
            published: true
        };
        await call(storage, 'save', context, item);
        expect(item.version).toBe('3');
        expect(item.published).toBe(true);
        expect(item.url).toBe(`/attachments/${alternateName}`);
    });

    it('should use additionalType as target model', async () => {
        const item = {
            name: `${prefix}document.pdf`,
            contentType: 'application/pdf',
            additionalType: 'Attachment'
        };
        await call(storage, 'save', context, item);
        const result = await call(storage, 'findOne', context, {
            name: item.name,
            additionalType: 'Attachment'
        });
        expect(result).toBeTruthy();
        expect(result.id).toBe(item.id);
    });

    it('should fail to save an invalid item', async () => {
        await expect(call(storage, 'save', context, null)).rejects.toThrow('Invalid argument. Expected object.');
        await expect(call(storage, 'save', context, 'a.pdf')).rejects.toThrow('Invalid argument. Expected object.');
    });

    it('should fail to save when target model is missing', async () => {
        await expect(call(storage, 'save', context, {
            name: `${prefix}a.pdf`,
            additionalType: 'MissingModel'
        })).rejects.toThrow('Attachment model cannot be found.');
    });

    it('should find attachments', async () => {
        await call(storage, 'save', context, { name: `${prefix}a.pdf`, contentType: 'application/pdf', keywords: prefix });
        await call(storage, 'save', context, { name: `${prefix}b.pdf`, contentType: 'application/pdf', keywords: prefix });
        await call(storage, 'save', context, { name: `${prefix}c.txt`, contentType: 'text/plain', keywords: prefix });
        const items = await call(storage, 'find', context, { contentType: 'application/pdf', keywords: prefix });
        expect(items.length).toBe(2);
        const item = await call(storage, 'findOne', context, { name: `${prefix}c.txt` });
        expect(item).toBeTruthy();
        expect(item.contentType).toBe('text/plain');
        const notFound = await call(storage, 'findOne', context, { name: `${prefix}missing.txt` });
        expect(notFound).toBeFalsy();
        await expect(call(storage, 'find', context, null)).resolves.toBeUndefined();
        await expect(call(storage, 'findOne', context, null)).resolves.toBeUndefined();
    });

    it('should check if attachment exists', async () => {
        await call(storage, 'save', context, { name: `${prefix}a.pdf`, contentType: 'application/pdf' });
        const exists = (query) => new Promise((resolve) => storage.exists(context, query, resolve));
        await expect(exists({ name: `${prefix}a.pdf` })).resolves.toBe(true);
        await expect(exists({ name: `${prefix}b.pdf` })).resolves.toBe(false);
    });

    it('should resolve physical path', async () => {
        const item = { name: `${prefix}a.pdf`, contentType: 'application/pdf' };
        await call(storage, 'save', context, item);
        const fileId = Base26Number.toBase26(item.id);
        const expected = path.join(root, fileId.substr(0, 1), fileId);
        // by id
        await expect(call(storage, 'resolvePhysicalPath', context, { id: item.id })).resolves.toBe(expected);
        // by query
        await expect(call(storage, 'resolvePhysicalPath', context, { name: item.name })).resolves.toBe(expected);
        await expect(call(storage, 'resolvePhysicalPath', context, { name: `${prefix}b.pdf` })).rejects.toThrow('Item cannot be found');
    });

    it('should resolve url', async () => {
        const item = { name: `${prefix}a.pdf`, contentType: 'application/pdf' };
        await call(storage, 'save', context, item);
        const expected = `/attachments/${item.alternateName}`;
        // by alternate name
        await expect(call(storage, 'resolveUrl', context, { alternateName: item.alternateName })).resolves.toBe(expected);
        // by query
        await expect(call(storage, 'resolveUrl', context, { name: item.name })).resolves.toBe(expected);
        await expect(call(storage, 'resolveUrl', context, { name: `${prefix}b.pdf` })).rejects.toThrow('Item cannot be found');
    });

    it('should copy file into storage and read it back', async () => {
        const attrs = { name: `${prefix}lorem-ipsum.pdf`, contentType: 'application/pdf' };
        await call(storage, 'copyFrom', context, sourceFile, attrs);
        expect(attrs.id).toBeTruthy();
        const physicalPath = await call(storage, 'resolvePhysicalPath', context, { id: attrs.id });
        expect(fs.existsSync(physicalPath)).toBe(true);
        expect(fs.readFileSync(physicalPath).equals(fs.readFileSync(sourceFile))).toBe(true);
        // copy a second file
        const copy = { name: `${prefix}copy.pdf`, contentType: 'application/pdf' };
        await call(storage, 'copyFrom', context, sourceFile, copy);
        expect(copy.id).not.toBe(attrs.id);
        // read stream
        const stream = await call(storage, 'createReadStream', context, { name: attrs.name });
        const chunks = [];
        for await (const chunk of stream) {
            chunks.push(chunk);
        }
        expect(Buffer.concat(chunks).equals(fs.readFileSync(sourceFile))).toBe(true);
    });

    it('should fail to copy a missing source file', async () => {
        const attrs = { name: `${prefix}missing.pdf`, contentType: 'application/pdf' };
        await expect(call(storage, 'copyFrom', context, path.join(tmpDir, 'missing.pdf'), attrs)).rejects.toThrow('The source file cannot be found');
        expect(attrs.id).toBeUndefined();
    });

    it('should fail to create read stream', async () => {
        await expect(call(storage, 'createReadStream', context, { name: `${prefix}missing.pdf` })).rejects.toThrow('Item cannot be found');
        // attachment exists but physical file does not
        await call(storage, 'save', context, { name: `${prefix}a.pdf`, contentType: 'application/pdf' });
        await expect(call(storage, 'createReadStream', context, { name: `${prefix}a.pdf` })).rejects.toBeInstanceOf(FileNotFoundError);
    });

    it('should fail to copy an empty item', async () => {
        await expect(call(storage, 'copyTo', context, null, tmpDir)).rejects.toThrow('The source item cannot be empty at this context');
    });
});
