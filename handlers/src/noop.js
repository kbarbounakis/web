// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2027, THEMOST LP All rights reserved
/**
 * @class
 * @constructor
 */
class NoopHandler {
    constructor() {
        //
    }

    /**
     * @returns NoopHandler
     * */
    static createInstance() {
        return new NoopHandler();
    }
}

/**
 * Creates a new instance of NoopHandler class
 * @returns {NoopHandler}
 */
function createInstance() {
    return new NoopHandler();
}

export {
    NoopHandler,
    createInstance
};
