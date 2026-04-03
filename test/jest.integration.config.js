const baseConfig = require('../jest.config.js');

module.exports = {
  ...baseConfig,
  rootDir: '..',
  testRegex: undefined,
  testMatch: ['<rootDir>/test/integration/**/*.spec.ts'],
};
