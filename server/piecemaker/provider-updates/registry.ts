import { execFile } from 'node:child_process';
import { createHash, verify } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';

const registry = 'https://registry.npmjs.org';
const publicKey = Buffer.from('MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEY6Ya7W++7aUPzvMTrezH6Ycx3c+HOKYCcNGybJZSCJq/fd7Qa8uuAKtdIkUQtQiEKERhAmE5lMMJhP8OkDOa2g==', 'base64');
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : '/usr/bin/tar';
const execute = promisify(execFile);

type Release = {
  name: string;
  version: string;
  dist: { tarball: string; integrity: string; signatures: { sig: string }[] };
};

async function request(url: string, timeout: number) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(timeout) });
  if (!response.ok || !response.body) throw new Error(`npm HTTP ${response.status}`);
  return response;
}

export async function metadata(name: string, tag = 'latest'): Promise<Release> {
  const response = await request(`${registry}/${name.replace('/', '%2f')}/${tag}`, 15000);
  const release = await response.json() as Release;
  if (release.name !== name || (tag === 'latest' ? !/^\d+\.\d+\.\d+$/.test(release.version) : release.version !== tag)) throw new Error('Version npm inattendue');
  return release;
}

export function verifyRelease({ name, version, dist }: Release) {
  const message = Buffer.from(`${name}@${version}:${dist.integrity}`);
  if (new URL(dist.tarball).origin !== registry || !dist.integrity.startsWith('sha512-') ||
    !dist.signatures.some(({ sig }) => verify('sha256', message, { key: publicKey, format: 'der', type: 'spki' }, Buffer.from(sig, 'base64')))) {
    throw new Error('Signature npm invalide');
  }
}

export async function download(release: Release, directory: string) {
  verifyRelease(release);
  const archive = path.join(directory, 'release.tgz');
  const response = await request(release.dist.tarball, 300000);
  const hash = createHash('sha512');
  let bytes = 0;
  await pipeline(response.body!, async function* (chunks) {
    for await (const chunk of chunks) {
      bytes += chunk.length;
      if (bytes > 512 * 1024 * 1024) throw new Error('Archive trop volumineuse');
      hash.update(chunk);
      yield chunk;
    }
  }, createWriteStream(archive, { flags: 'wx' }));
  if (`sha512-${hash.digest('base64')}` !== release.dist.integrity) throw new Error('Empreinte npm invalide');
  const options = { timeout: 120000, windowsHide: true, maxBuffer: 16 * 1024 * 1024 };
  const { stdout } = await execute(tar, ['-tvzf', archive], options);
  for (const line of stdout.trimEnd().split(/\r?\n/)) {
    if (!/^[-d]/.test(line) || !/\spackage\//.test(line) || /\\|(?:^|\/)\.\.(?:\/|$)/.test(line)) throw new Error('Entrée tar invalide');
  }
  const target = path.join(directory, 'package');
  await mkdir(target);
  await execute(tar, ['-xzf', archive, '--strip-components', '1', '-C', target], options);
  await rm(archive);
  const manifest = JSON.parse(await readFile(path.join(target, 'package.json'), 'utf8'));
  if (manifest.name !== release.name || manifest.version !== release.version) throw new Error('Paquet inattendu');
}
