import fs from 'node:fs';
import { rootCertificates } from 'node:tls';

import * as bundled from '@mistralai/mistralai';
import { ProxyAgent } from 'undici';

import { mistralSdk } from '../provider-updates/mistral.js';
import { providerSessions } from '../provider-updates/sessions.js';

export async function createMistralClient(apiKey: string, onRequest?: () => void) {
  const file = providerSessions.current('mistral');
  const { Mistral, HTTPClient } = file ? await mistralSdk(file).catch(error => {
    console.warn('[PieceMaker] SDK Mistral local indisponible', error);
    return bundled;
  }) : bundled;
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const certificate = process.env.NODE_EXTRA_CA_CERTS;
  const dispatcher = proxy ? new ProxyAgent({
    uri: proxy,
    requestTls: certificate ? { ca: [...rootCertificates, fs.readFileSync(certificate, 'utf8')] } : undefined,
  }) : undefined;
  const httpClient = new HTTPClient({
    fetcher: (input, init) => {
      const request = fetch(input, { ...init, ...(dispatcher ? { dispatcher } : {}) } as Parameters<typeof fetch>[1]);
      onRequest?.();
      return request;
    },
  });
  return {
    client: new Mistral({ apiKey, httpClient, server: 'eu', timeoutMs: 120000 }),
    close: async () => { await dispatcher?.close(); },
  };
}
