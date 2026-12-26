import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = existsSync(join(here, 'upstream', 'package.json')) ? join(here, 'upstream') : resolve(here, '..');
const target = resolve(process.argv[2] ?? join(root, 'dist', 'catalogs', 'angular-kit', 'downloads'));
const build = join(root, 'dist', 'angular');
if (!existsSync(join(build, 'adapters/angular/index.js'))) {
  throw new Error('Build the partial-Ivy Angular adapter with npm run build:angular first.');
}
const source = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const temp = await mkdtemp(join(tmpdir(), 'adsq-angular-kit-pack-'));
try {
  const component = './dist/angular/adapters/angular/index';
  const manifest = {
    name: '@adsq/angular-kit',
    version: source.version,
    description: 'Standalone Angular UI components and shared design tokens for Angular Kit.',
    type: 'module',
    license: source.license,
    repository: source.repository,
    homepage: 'https://angularkit.adsq.work/',
    main: component + '.js',
    types: component + '.d.ts',
    sideEffects: ['**/*.css'],
    exports: {
      '.': { types: component + '.d.ts', import: component + '.js', default: component + '.js' },
      './styles.css': './adapters/angular/styles.css',
      './styles/*.css': './adapters/angular/styles/*.css',
      './tokens.css': './src/tokens.css',
      './skins.css': './src/skins.css',
      './skins/*.css': './src/skins/*.css',
      './coins/*': './coins/*',
      './package.json': './package.json',
    },
    peerDependencies: {
      '@angular/common': source.peerDependencies['@angular/common'],
      '@angular/core': source.peerDependencies['@angular/core'],
    },
  };
  await mkdir(join(temp, 'dist'), { recursive: true });
  await mkdir(join(temp, 'adapters', 'angular'), { recursive: true });
  await mkdir(join(temp, 'src'), { recursive: true });
  await cp(build, join(temp, 'dist/angular'), { recursive: true, filter: path => !path.endsWith('.tsbuildinfo') });
  await cp(join(root, 'coins'), join(temp, 'coins'), { recursive: true });
  await cp(join(root, 'LICENSE'), join(temp, 'LICENSE'));
  await cp(join(root, 'llms/angular.txt'), join(temp, 'llms.txt'));
  await cp(join(root, 'adapters/angular/styles.css'), join(temp, 'adapters/angular/styles.css'));
  await cp(join(root, 'adapters/angular/host.css'), join(temp, 'adapters/angular/host.css'));
  await cp(join(root, 'adapters/angular/styles'), join(temp, 'adapters/angular/styles'), { recursive: true });
  for (const file of await readdir(join(root, 'src'))) {
    if (file.endsWith('.css')) await cp(join(root, 'src', file), join(temp, 'src', file));
  }
  await cp(join(root, 'src/skins'), join(temp, 'src/skins'), { recursive: true });
  await writeFile(join(temp, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  await writeFile(join(temp, 'README.md'), `# Angular Kit

Angular components, matching styles and design tokens. See [the catalog](https://angularkit.adsq.work/) for examples and API documentation.

\`\`\`bash
npm install https://angularkit.adsq.work/downloads/adsq-angular-kit-${source.version}.tgz
\`\`\`

Add these to your application's global CSS:

\`\`\`css
@import "@adsq/angular-kit/tokens.css";
@import "@adsq/angular-kit/styles.css";
\`\`\`

Import standalone components from the root, for example \`import { Kbd } from "@adsq/angular-kit"\`.
Angular Kit requires compatible Angular core and common peers. It ships partial-Ivy output for the Angular linker.
`);
  await mkdir(target, { recursive: true });
  execFileSync('npm', ['pack', '--ignore-scripts', '--cache', join(tmpdir(), 'adsq-angular-kit-npm-cache'), '--pack-destination', target], { cwd: temp, stdio: 'inherit' });
} finally {
  await rm(temp, { recursive: true, force: true });
}
