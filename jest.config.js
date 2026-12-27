module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  collectCoverageFrom: ['src/domain/*.ts', '!src/domain/types.ts'],
  coverageThreshold: { global: { lines: 90 } },
};
