const babel = require('@rollup/plugin-babel');
const json = require('@rollup/plugin-json');
const { dts } = require('rollup-plugin-dts');
const path = require('path');
const fs = require('fs');
const { builtinModules } = require('module');
const pkg = require('./package.json');

const externalModules = [
    ...Object.keys(pkg.dependencies),
    ...Object.keys(pkg.peerDependencies),
    ...builtinModules
];
// match both a module and its sub-paths e.g. @themost/data/data-expand-resolver
const external = (id) => externalModules.some((name) => id === name || id.startsWith(`${name}/`));

// resolve relative imports of a directory e.g. ./handlers to its index.js
const resolveDirectories = () => ({
    name: 'resolve-directories',
    resolveId(id, importer) {
        if (importer && id.startsWith('.')) {
            const index = path.resolve(path.dirname(importer), id, 'index.js');
            return fs.existsSync(index) ? index : null;
        }
        return null;
    }
});

// copy the error page which is being loaded by app.js from __dirname
const copyErrorPage = () => ({
    name: 'copy-error-page',
    generateBundle() {
        this.emitFile({
            type: 'asset',
            fileName: 'http-error.html.ejs',
            source: fs.readFileSync(path.resolve(__dirname, 'src/http-error.html.ejs'))
        });
    }
});

// application modules (custom handlers, controllers, extensions etc) are being loaded dynamically
// by using require() which is not available in es modules
const requireShim = [
    'import { createRequire as __createRequire } from \'module\';',
    'import { fileURLToPath as __fileURLToPath } from \'url\';',
    'const require = __createRequire(import.meta.url);',
    'const __dirname = __fileURLToPath(new URL(\'.\', import.meta.url));'
].join('\n');

const output = (format, suffix) => ({
    file: `dist/index.${suffix}.js`,
    format,
    // es modules require the full path of a sub-module
    paths: {
        '@themost/data/data-expand-resolver': '@themost/data/data-expand-resolver.js'
    },
    sourcemap: true
});

module.exports = [
    {
        input: './src/index.js',
        output: [
            output('cjs', 'cjs'),
            { ...output('esm', 'esm'), banner: requireShim }
        ],
        external,
        plugins: [
            resolveDirectories(),
            json(),
            babel({ babelHelpers: 'bundled', extensions: ['.js'] }),
            copyErrorPage()
        ]
    },
    {
        input: './src/index.d.ts',
        output: {
            file: 'dist/index.d.ts',
            format: 'es'
        },
        external,
        plugins: [dts()]
    }
];
