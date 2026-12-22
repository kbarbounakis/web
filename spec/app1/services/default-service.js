const { ApplicationService } = require('@themost/common');

class DefaultService extends ApplicationService {
    constructor(app) {
        super(app);
    }
}

module.exports = DefaultService;
