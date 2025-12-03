// eslint.config.cjs
// Plugin UI5 (nếu chưa cài: npm i -D eslint-plugin-openui5)
const openui5 = require('eslint-plugin-openui5');

// Lấy bộ rule recommended của plugin (nếu có)
const ui5Recommended = openui5.configs?.recommended || { rules: {} };

module.exports = [
  // Bỏ qua thư mục build và node_modules
  {
    ignores: ['dist/**', 'node_modules/**', 'webapp/test/**']
  },

  // Rule áp dụng cho tất cả file JS trong webapp
  {
    files: ['webapp/**/*.js'],
    languageOptions: {
      ecmaVersion: 2021,
      sourceType: 'script', // UI5 dùng sap.ui.define
      globals: {
        sap: 'readonly',
        jQuery: 'readonly',
        $: 'readonly',
        window: 'readonly',
        document: 'readonly'
      }
    },
    rules: {
      // ----- rule từ eslint-plugin-openui5 -----
      ...(ui5Recommended.rules || {}),

      // ----- convention thêm cho project -----
      // Sử dùng const/let thay vì dùng var
      'no-var': 'error',
      'prefer-const': 'error',

      // Hạn chế console.log, nhưng cho phép warn/error
      'no-console': ['warn', { allow: ['warn', 'error'] }],

      // Cấm debugger, alert
      'no-debugger': 'error',
      'no-alert': 'error',

      // Bắt dùng so sánh ===, trừ trường hợp so sánh với null
      'eqeqeq': ['error', 'always', { null: 'ignore' }],

      // Biến/param không dùng thì chỉ warning, cho phép tên bắt đầu bằng _
      'no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_'
        }
      ],
      
      // BẮT BUỘC dùng dấu nháy đơn '
      // CHO PHÉP dùng template string `
      // KHÔNG CHO PHÉP dùng dấu '
      'quotes': ['error', 'single', { 'allowTemplateLiterals': true }],
      'no-multi-spaces': 'warn',
      'no-trailing-spaces': 'warn',
      'semi': ['error', 'always'],
      'no-empty': 'warn',
      'no-irregular-whitespace': 'warn',
      'curly': 'error',
      'indent': ['error', 2],
      'complexity': ['warn', 10],
      'max-nested-callbacks': ['warn', 3],
      'no-alert': 'error',
      'no-async-promise-executor': 'error',
      'no-shadow': 'warn',
      'no-unused-expressions': 'warn',
      'prefer-template': 'warn',
      'padding-line-between-statements': [
        'error',
        { 'blankLine': 'always', 'prev': '*', 'next': 'return' }
      ]
    }
  }
];
