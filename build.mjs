import { build } from 'esbuild';
import fs from 'node:fs';
const r = (f) => fs.readFileSync(f, 'utf8');
const { outputFiles } = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  loader: { '.glb': 'binary', '.flac': 'binary', '.mp3': 'binary', '.webp': 'dataurl', '.png': 'dataurl' },
  format: 'iife',
  target: 'es2020',
  minify: true,
  write: false,
  legalComments: 'inline',
});
const fonts = ['nunito', 'manrope']
  .flatMap((f) =>
    ['latin', 'cyrillic'].map((lang) => {
      const data = fs.readFileSync(
        'node_modules/@fontsource-variable/' + f + '/files/' + f + '-' + lang + '-wght-normal.woff2',
      );
      return (
        '@font-face{font-family:' +
        f +
        ';font-weight:200 1000;font-display:swap;src:url(data:font/woff2;base64,' +
        data.toString('base64') +
        ') format("woff2");unicode-range:' +
        (lang === 'latin' ? 'U+0000-024F,U+2000-206F,U+20BD,U+2116,U+2190-21FF' : 'U+0400-052F') +
        '}'
      );
    }),
  )
  .join('');
const legal = ['three', '@fontsource-variable/nunito', '@fontsource-variable/manrope']
  .map((p) => r('node_modules/' + p + '/LICENSE'))
  .join('\n');
const html = r('src/layout.html')
  .replace('/*FAVICON*/', fs.readFileSync('src/favicon.png').toString('base64'))
  .replace(
    '/*STYLE*/',
    () =>
      fonts +
      ['style','atlas','course','evolution','hud'].map(file => r('src/'+file+'.css')).join('\n'),
  )
  .replace('/*SCRIPT*/', () => outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace(
    '<!--LICENSES-->',
    () => '<template id="licenses">' + legal.replaceAll('<', '&lt;') + '</template>',
  );
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
console.log('Готово: dist/index.html', Buffer.byteLength(html));
