/**
 * Llançador de Chromium compartit (screenshot + generate-og).
 * Workaround: @sparticuz/chromium només extreu les .so de suport en
 * Amazon Linux 2023; aquest sandbox és Debian → les extrec a mà.
 */
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import chromium, { inflate, setupLambdaEnvironment } from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

export async function launchBrowser() {
  const require = createRequire(import.meta.url);
  const pkgDir = join(dirname(require.resolve('@sparticuz/chromium')), '..');
  const alLib = join(tmpdir(), 'al2023', 'lib');
  if (!existsSync(alLib)) {
    await inflate(join(pkgDir, 'bin', 'al2023.tar.br'));
  }
  setupLambdaEnvironment(alLib);

  return puppeteer.launch({
    args: [...chromium.args, '--no-sandbox', '--disable-dev-shm-usage'],
    executablePath: await chromium.executablePath(),
    headless: chromium.headless,
    env: { ...process.env },
  });
}
