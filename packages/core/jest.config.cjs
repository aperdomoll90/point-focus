module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: { module: 'CommonJS', moduleResolution: 'Node', esModuleInterop: true, isolatedModules: true } }],
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
}
