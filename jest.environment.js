// noinspection NpmUsedModulesInstalled
const { TestEnvironment } = require('jest-environment-node');

// Ignore only the experimental warning emitted by node:sqlite.
// This must be done here and not in `setupFiles`, because test environments are loaded
// in the real node process, while setup files get a sandboxed copy of `process`.
const suppressed = Symbol.for('@themost/web/jest/suppressSqliteWarning');
if (!process[suppressed]) {
  process[suppressed] = true;
  const emitWarning = process.emitWarning;
  process.emitWarning = function (warning, ...args) {
    const message = warning instanceof Error ? warning.message : String(warning);
    if (message.startsWith('SQLite is an experimental feature')) {
      return;
    }
    return emitWarning.call(this, warning, ...args);
  };
}

module.exports = TestEnvironment;
