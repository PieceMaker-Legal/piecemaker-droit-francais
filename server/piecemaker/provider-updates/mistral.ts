import { realpathSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const requireModule = createRequire(import.meta.url);
type MistralSdk = typeof import('@mistralai/mistralai');
const loaded = new Map<string, Promise<MistralSdk>>();

function resolveDependencies(file: string) {
  const prefix = pathToFileURL(path.dirname(realpathSync(file)) + path.sep).href;
  const parentURL = pathToFileURL(requireModule.resolve('@mistralai/mistralai')).href;
  return registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL?.startsWith(prefix) && /^[@a-z]/i.test(specifier) && !specifier.includes(':')) {
        return next(specifier, { ...context, parentURL });
      }
      return next(specifier, context);
    },
  });
}

export async function mistralSdk(file: string) {
  let sdk = loaded.get(file);
  if (!sdk) {
    const hooks = resolveDependencies(file);
    sdk = import(pathToFileURL(file).href).finally(() => hooks.deregister()) as Promise<MistralSdk>;
    loaded.set(file, sdk);
  }
  return sdk;
}

export async function checkMistral(file: string) {
  const sdk = await mistralSdk(file);
  const httpClient = new sdk.HTTPClient({ fetcher: async request => {
    if (request.url !== 'https://api.eu.mistral.ai/v1/models') throw new Error('Serveur Mistral inattendu');
    return Response.json({ data: [] });
  } });
  const client = new sdk.Mistral({ apiKey: 'test', server: 'eu', httpClient });
  if (typeof client.chat.stream !== 'function' || typeof client.models.retrieve !== 'function') throw new Error('SDK Mistral incompatible');
  await client.models.list(undefined, { retries: { strategy: 'none' } });
}
