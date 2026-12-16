module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testTimeout: 30000,
  maxWorkers: 2,
  roots: ['<rootDir>/src'],
  testRegex: '.*\\.(spec|e2e-spec)\\.ts$',
  moduleFileExtensions: ['ts', 'js', 'json'],
  moduleNameMapper: {
    '^@yatri/types$': '<rootDir>/../../packages/types/src/index.ts',
    '^@yatri/config$': '<rootDir>/../../packages/config/src/index.ts',
    '^@yatri/utils$': '<rootDir>/../../packages/utils/src/index.ts',
    '^@yatri/utils/(.*)$': '<rootDir>/../../packages/utils/src/$1.ts',
    '^@yatri/validation$': '<rootDir>/../../packages/validation/src/index.ts',
    '^@yatri/database$': '<rootDir>/../../packages/database/src/index.ts',
    '^@yatri/geospatial$': '<rootDir>/../../packages/geospatial/src/index.ts',
    '^@yatri/pricing$': '<rootDir>/../../packages/pricing/src/index.ts',
    '^@yatri/ride-matching$': '<rootDir>/../../packages/ride-matching/src/index.ts',
    '^@yatri/notifications$': '<rootDir>/../../packages/notifications/src/index.ts',
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.json',
      },
    ],
  },
};
