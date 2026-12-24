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

// the packages of this repository
const packages = {
    '@themost/web': path.resolve(__dirname, 'src/index.js'),
    '@themost/web/handlers': path.resolve(__dirname, 'handlers/src/index.js'),
    '@themost/web/controllers': path.resolve(__dirname, 'controllers/src/index.js')
};

// resolve @themost/web, @themost/web/handlers and @themost/web/controllers to their sources
// and relative imports of a directory e.g. ../../src to its index.js
const resolvePackages = () => ({
    name: 'resolve-packages',
    resolveId(id, importer) {
        if (packages[id]) {
            return packages[id];
        }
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
            fileName: 'dist/http-error.html.ejs',
            source: fs.readFileSync(path.resolve(__dirname, 'src/http-error.html.ejs'))
        });
    }
});

// application modules (handlers, controllers, extensions etc) are being loaded dynamically
// by using require() which is not available in es modules
const requireShim = [
    'import { createRequire as __createRequire } from \'module\';',
    'import { fileURLToPath as __fileURLToPath } from \'url\';',
    'const require = __createRequire(import.meta.url);',
    'const __dirname = __fileURLToPath(new URL(\'.\', import.meta.url));'
].join('\n');

const output = (format, suffix) => ({
    dir: '.',
    format,
    entryFileNames: `[name].${suffix}.js`,
    // shared code must be placed in dist because of the usage of __dirname
    chunkFileNames: `dist/web.${suffix}.js`,
    // everything is shared by the three packages
    manualChunks: () => 'web',
    // es modules require the full path of a sub-module
    paths: {
        '@themost/data/data-expand-resolver': '@themost/data/data-expand-resolver.js'
    },
    sourcemap: true
});

// handlers and controllers use types of the root package e.g. ../../src/types
const resolveRootTypes = () => ({
    name: 'resolve-root-types',
    resolveId: (id) => id.startsWith('../../src') ? { id: '@themost/web', external: true } : null
});

const types = (dir) => ({
    input: `./${dir}src/index.d.ts`,
    output: {
        file: `${dir}dist/index.d.ts`,
        format: 'es'
    },
    external: (id) => external(id) || id.startsWith('@themost/web'),
    plugins: [resolveRootTypes(), dts()]
});

module.exports = [
    // The three packages depend on each other (web -> handlers -> controllers -> web).
    // Build them together in order to share the same classes and keep a valid order of execution.
    {
        input: {
            'dist/index': packages['@themost/web'],
            'handlers/dist/index': packages['@themost/web/handlers'],
            'controllers/dist/index': packages['@themost/web/controllers']
        },
        output: [
            output('cjs', 'cjs'),
            output('esm', 'esm')
        ].map((item) => item.format === 'esm' ? { ...item, banner: (chunk) => chunk.isEntry ? '' : requireShim } : item),
        external,
        plugins: [
            resolvePackages(),
            json(),
            babel({ babelHelpers: 'bundled', extensions: ['.js'] }),
            copyErrorPage()
        ],
        onwarn(warning, warn) {
            // circular dependencies between packages are expected
            if (warning.code !== 'CIRCULAR_DEPENDENCY') {
                warn(warning);
            }
        }
    },
    types(''),
    types('handlers/'),
    types('controllers/')
];
