import { tresLintConfig } from '@tresjs/eslint-config'

export default tresLintConfig({

}, {
  ignores: ['src/components/vibe3dDigitalAssetComponent/vendor/**'],
}, {
  rules: {
    'style/max-statements-per-line': 'off',
  },
})
