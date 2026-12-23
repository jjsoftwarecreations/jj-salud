import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['build/', 'dist/', 'node_modules/', 'nucleo/node_modules/', 'www/revisa.js'] },
  js.configs.recommended,
  { files: ['src/**/*.js', 'nucleo/js/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['herramientas/**', 'nucleo/herramientas/**', 'nucleo/pruebas/**', 'pruebas/**'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  { files: ['nucleo/js/obrero.js'], languageOptions: { globals: globals.worker } },
];
