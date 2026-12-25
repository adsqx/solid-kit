import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = existsSync(join(here, 'upstream/package.json')) ? join(here, 'upstream') : resolve(here, '..');
const req = createRequire(join(root, 'package.json'));
const { version } = req('./package.json');
const tarball = resolve(process.argv[2] ?? join(root, 'dist/catalogs/angular-kit/downloads', `adsq-angular-kit-${version}.tgz`));
const usagePath = process.argv[3] && resolve(process.argv[3]);
const consumer = await mkdtemp(join(tmpdir(), 'adsq-angular-kit-consumer-'));
try {
  await writeFile(join(consumer, 'package.json'), JSON.stringify({ name: 'angular-kit-consumer', private: true, type: 'module' }));
  execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--offline', '--legacy-peer-deps', '--cache',
     join(tmpdir(), 'adsq-angular-kit-npm-cache'), tarball], { cwd: consumer, stdio: 'inherit' });
  assert.deepEqual(await readdir(join(consumer, 'node_modules/@adsq')), ['angular-kit']);
  // Use the checkout's exact Angular peer versions without fetching from an npm registry.
  for (const dep of ['@angular', 'rxjs', 'tslib']) {
    await symlink(join(root, 'node_modules', dep), join(consumer, 'node_modules', dep), 'junction');
  }
  const sources = {};
  if (usagePath) {
    Object.assign(sources, JSON.parse(await readFile(usagePath, 'utf8')));
    assert.equal(Object.keys(sources).length, 128);
  }
  sources.Kbd ??= `
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Kbd } from '@adsq/angular-kit';

@Component({
  selector: 'kit-catalog-kbd',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Kbd],
  template: '<kbd kitKbd>⌘ K</kbd>'
})
export class KbdExample {}
`;
  await mkdir(join(consumer, 'examples'));
  for (const [name, snippet] of Object.entries(sources)) {
    assert.match(snippet, /['"]@adsq\/angular-kit['"]/);
    assert.doesNotMatch(snippet, /@adsq\/solid-kit|@adsq\/react-kit/);
    await writeFile(join(consumer, 'examples', name + '.ts'), snippet);
  }
  await writeFile(join(consumer, 'main.ts'), `
import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { KbdExample } from './examples/Kbd.js';
void bootstrapApplication(KbdExample, { providers: [provideZonelessChangeDetection()] });
`);
  await writeFile(join(consumer, 'style.css'), `
@import "@adsq/angular-kit/tokens.css";
@import "@adsq/angular-kit/styles.css";
@import "@adsq/angular-kit/skins.css";
`);
  await writeFile(join(consumer, 'tsconfig.json'), JSON.stringify({
    compilerOptions: { strict: true, target: 'ES2022', module: 'ES2022', moduleResolution: 'Bundler',
      experimentalDecorators: true, rootDir: '.', outDir: 'dist', skipLibCheck: true, types: [] },
    angularCompilerOptions: { strictTemplates: true, compilationMode: 'full' },
    include: ['main.ts', 'examples/*.ts'],
  }));
  execFileSync(process.execPath, [join(root, 'node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js'), '-p', 'tsconfig.json'], {
    cwd: consumer, stdio: 'inherit',
  });
  const { build } = req('esbuild');
  const { transformAsync } = req('@babel/core');
  const { default: linker } = await import(pathToFileURL(req.resolve('@angular/compiler-cli/linker/babel')));
  const base = { absWorkingDir: consumer, bundle: true, write: false, target: 'es2022' };
  const script = await build({ ...base, entryPoints: ['dist/main.js'], format: 'esm', minify: true,
    define: { ngDevMode: 'false', ngJitMode: 'false' }, plugins: [{
      name: 'angular-linker',
      setup(ctx) {
        ctx.onLoad({ filter: /@(?:angular|adsq)[\\/].*\.m?js$/ }, async ({ path }) => {
          const source = await readFile(path, 'utf8');
          if (!source.includes('ɵɵngDeclare')) return;
          const linked = await transformAsync(source, { filename: path, plugins: [linker], configFile: false, babelrc: false });
          return { contents: linked.code };
        });
      },
    }],
  });
  const styles = await build({ ...base, entryPoints: ['style.css'] });
  assert.match(styles.outputFiles[0].text, /\.kit-kbd/);
  const { chromium } = req('playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route('https://angular-kit-consumer.test/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/app.js') return route.fulfill({ contentType: 'text/javascript', body: script.outputFiles[0].text });
      if (path === '/app.css') return route.fulfill({ contentType: 'text/css', body: styles.outputFiles[0].text });
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/app.css"><kit-catalog-kbd></kit-catalog-kbd><script type="module" src="/app.js"></script>' });
    });
    await page.goto('https://angular-kit-consumer.test/');
    const kbd = page.locator('kbd.kit-kbd');
    await kbd.waitFor();
    assert.equal(await kbd.textContent(), '⌘ K');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
  console.log(`Angular Kit tarball: ${Object.keys(sources).length} AOT example(s), linked Kbd render and packaged CSS passed.`);
} finally { await rm(consumer, { recursive: true, force: true }); }
