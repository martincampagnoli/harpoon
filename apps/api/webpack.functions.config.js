// Bundles src/function.ts for Cloud Functions (2nd gen).
// Output + generated package.json land in dist/apps/api-functions,
// which firebase.json deploys as the "api" codebase.
const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');

module.exports = {
  output: {
    path: join(__dirname, '../../dist/apps/api-functions'),
    clean: true,
    // Cloud Functions loads exports from main.js
    library: { type: 'commonjs2' },
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/function.ts',
      tsConfig: './tsconfig.app.json',
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: true,
      sourceMap: true,
    }),
  ],
};
