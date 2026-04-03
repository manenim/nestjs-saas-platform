import baseConfig from '../jest.config';

export default {
  ...baseConfig,
  testMatch: ['<rootDir>/test/integration/**/*.spec.ts'],
};
