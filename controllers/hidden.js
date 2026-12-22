// @themost-framework 2.0 Codename Blueshift Copyright (c) 2017-2025, THEMOST LP All rights reserved
var HttpController = require("../mvc").HttpController;
/**
 * @class
 * @augments HttpController
 */
class HttpHiddenController extends HttpController {
    /**
     * @param {HttpContext} context
     */
    constructor(context) {
        super(context);
    }
}

if (typeof module !== 'undefined') {
    module.exports = HttpHiddenController;
}