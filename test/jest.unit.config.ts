import baseConfig from '../jest.config';

export default {
  ...baseConfig,
  testMatch: ['<rootDir>/test/unit/**/*.spec.ts'],
};
