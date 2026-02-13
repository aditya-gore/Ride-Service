/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/*.test.js', '**/__tests__/**/*.js'],
  roots: ['<rootDir>/shared', '<rootDir>/services'],
  moduleNameMapper: {
    '^@ride-service/shared$': '<rootDir>/shared',
    '^@ride-service/shared/(.*)$': '<rootDir>/shared/$1',
  },
  modulePathIgnorePatterns: ['/node_modules/'],
  collectCoverageFrom: [
    'shared/**/*.js',
    'services/*/src/**/*.js',
  ],
  coveragePathIgnorePatterns: [
    '/node_modules/',
    '\\.test\\.js$',
    '/__tests__/',
    '/index\\.js$',
    '/db\\.js$',
    '/tracing\\.js$',
    '/app\\.js$',
  ],
  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      statements: 70,
      branches: 60,
      functions: 65,
      lines: 70,
    },
  },
  testTimeout: 15000,
  globalSetup: '<rootDir>/jest.globalSetup.js',
  globalTeardown: '<rootDir>/jest.globalTeardown.js',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
};
