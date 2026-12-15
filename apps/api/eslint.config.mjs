import rootConfig from '../../eslint.config.mjs';

export default [
  ...rootConfig,
  {
    rules: {
      // NestJS emitDecoratorMetadata requires runtime class imports for constructor DI.
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
];
