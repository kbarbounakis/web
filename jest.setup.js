const { Console } = require('console');

// Jest replaces the global console with one that appends the call site to every message
// e.g. "at TraceLogger.write (node_modules/@themost/common/utils.js:1028:17)".
// Use a plain console instead, in order to print messages as they are.
// NullConsole is used by jest --silent and should be preserved.
if (global.console.constructor.name !== 'NullConsole') {
  // noinspection JSValidateTypes,JSCheckFunctionSignatures
  global.console = new Console(process.stdout, process.stderr);
}
