/** @type {import('jest').Config} */
module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    // TypeORM entities use decorators (emitDecoratorMetadata) that need the
    // reflect-metadata polyfill loaded before the entity classes are evaluated.
    setupFiles: ['reflect-metadata'],
    roots: ['<rootDir>/src'],
    testMatch: ['**/*.spec.ts'],
    moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
        '^@api/(.*)$': '<rootDir>/src/api/$1',
        '^@config/(.*)$': '<rootDir>/src/config/$1',
        '^@db/(.*)$': '<rootDir>/src/database/$1',
        '^@interfaces/(.*)$': '<rootDir>/src/interfaces/$1',
        '^@services/(.*)$': '<rootDir>/src/services/$1',
        '^@shared/(.*)$': '<rootDir>/src/shared/$1',
    },
};
