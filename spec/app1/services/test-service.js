const { ApplicationService } = require('@themost/common');

class TestService extends ApplicationService {
    constructor(app) {
        super(app);
    }
    getMessage() {
        return 'Hello from TestService';
    }
}

class TestStrategy extends TestService {
    constructor(app) {
        super(app);
    }
    getMessage() {
        return 'Hello from TestStrategy';
    }
}

module.exports = {
    TestService,
    TestStrategy
};
