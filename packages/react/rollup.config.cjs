const resolve = require('@rollup/plugin-node-resolve')
const commonjs = require('@rollup/plugin-commonjs')
const postcss = require('rollup-plugin-postcss')
const dts = require('rollup-plugin-dts').default
const typescript = require('@rollup/plugin-typescript')

const external = ['react', 'react-dom', 'react/jsx-runtime']

module.exports = [
  {
    input: 'src/index.tsx',
    output: [
      { file: 'dist/index.cjs', format: 'cjs', sourcemap: true },
      { file: 'dist/index.js', format: 'es', sourcemap: true },
    ],
    plugins: [
      resolve({ extensions: ['.js', '.jsx', '.ts', '.tsx', '.css'] }),
      commonjs(),
      postcss({ inject: true, extract: false, minimize: true }),
      typescript({ tsconfig: './tsconfig.json', declaration: false, declarationDir: undefined, compilerOptions: { paths: {} }, exclude: ['**/*.test.tsx', 'jest.setup.ts'] }),
    ],
    external: id => external.includes(id),
  },
  {
    input: 'src/index.tsx',
    output: { file: 'dist/index.d.ts', format: 'es' },
    plugins: [dts()],
    external: [/\.css$/, ...external],
  },
]
