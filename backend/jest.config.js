/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js'],
  testTimeout: 30000,
  // globalSetup runs once before all suites in its own process — sets env vars
  globalSetup: '<rootDir>/jest.globalSetup.js',
  // setupFiles runs before each test file in the test worker process
  setupFiles: ['<rootDir>/jest.setup.js'],
};
