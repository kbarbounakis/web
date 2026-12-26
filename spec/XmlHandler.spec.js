const {XmlHandler} = require('@themost/web');
const {Document} = require('@xmldom/xmldom');
const util = require('util');

describe('XmlHandler', () => {
    const createContext = (body) => ({
        request: {
            method: 'POST',
            headers: {
                'content-type': 'application/xml'
            },
            body
        }
    });

    it('should validate well-formed XML', async () => {
        const handler = new XmlHandler();
        const validateRequestAsync = util.promisify(handler.validateRequest);
        const context = createContext(`
            <note>
                <to>Tove</to>
                <from>Jani</from>
                <heading>Reminder</heading>
                <body>Don't forget me this weekend!</body>
            </note>
        `);
        await expect(validateRequestAsync(context)).resolves.toBeUndefined();
        expect(context.request.body).toBeInstanceOf(Document);
    });

    it('should reject malformed XML', async () => {
        const handler = new XmlHandler();
        const validateRequestAsync = util.promisify(handler.validateRequest);
        await expect(validateRequestAsync(createContext('<note><to>Tove</note>')))
            .rejects.toBeInstanceOf(Error);
    });
});
