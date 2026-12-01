const resolve = require('@rollup/plugin-node-resolve')
const typescript = require('@rollup/plugin-typescript')
const terser = require('@rollup/plugin-terser')
const dts = require('rollup-plugin-dts').default
const fs = require('fs')
const path = require('path')

const copyCss = () => ({
  name: 'copy-css',
  writeBundle() {
    fs.copyFileSync(path.resolve(__dirname, 'src/point-focus.css'), path.resolve(__dirname, 'dist/point-focus.css'))
  },
})

const ts = () => typescript({ tsconfig: './tsconfig.json', declaration: false, declarationDir: undefined, exclude: ['**/*.test.ts'] })

module.exports = [
  {
    input: 'src/index.ts',
    output: [
      { file: 'dist/index.js', format: 'es', sourcemap: true },
      { file: 'dist/index.cjs', format: 'cjs', sourcemap: true },
    ],
    plugins: [resolve(), ts(), copyCss()],
  },
  {
    input: 'src/auto.ts',
    output: { file: 'dist/point-focus.min.js', format: 'iife', sourcemap: true },
    plugins: [resolve(), ts(), terser()],
  },
  {
    input: 'src/index.ts',
    output: { file: 'dist/index.d.ts', format: 'es' },
    plugins: [dts()],
  },
]
