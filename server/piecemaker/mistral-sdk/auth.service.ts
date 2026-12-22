import { createHash } from 'node:crypto';

import type { ModelList } from '@mistralai/mistralai/models/components';

import { credentialsDb } from '@/modules/database/index.js';
import { AppError } from '@/shared/utils.js';

import { browserLogin } from '../../../scripts/piecemaker/mistral-sdk/browser-login.mjs';

import { lastCredentialUse, recordCredentialUse } from './credential-usage.js';
import { createMistralClient } from './client.js';

export const CREDENTIAL_TYPE = 'mistral_sdk';

type LoginAttempt = {
  state: 'pending' | 'connected' | 'error';
  url: Promise<string>;
  error: string | null;
};

export function createMistralSdkAuthService(
  credentials: Pick<typeof credentialsDb, 'getCredentials' | 'getActiveCredential' | 'createCredential' | 'deleteCredential'> = credentialsDb,
  authenticate = browserLogin,
) {
  const attempts = new Map<number, LoginAttempt>();
  const catalogs = new Map<number, {
    credential: string;
    expiresAt: number;
    refreshAfter: number;
    pending: boolean;
    result: Promise<ModelList | null>;
  }>();
  const key = (userId: number) => credentials.getActiveCredential(userId, CREDENTIAL_TYPE);
  const credentialId = (userId: number) => credentials === credentialsDb
    ? credentials.getCredentials(userId, CREDENTIAL_TYPE).find(row => row.is_active)?.id
    : undefined;
  const removeCredentials = (userId: number) => {
    for (const credential of credentials.getCredentials(userId, CREDENTIAL_TYPE)) credentials.deleteCredential(userId, credential.id);
  };

  return {
    status(userId: number) {
      const id = credentialId(userId);
      return {
        lastUsedAt: id === undefined ? null : lastCredentialUse(id),
        authenticated: Boolean(key(userId)),
        loginState: attempts.get(userId)?.state ?? 'idle',
        error: attempts.get(userId)?.error ?? null,
      };
    },

    startLogin(userId: number): Promise<string> {
      const pending = attempts.get(userId);
      if (pending?.state === 'pending') return pending.url;
      let open!: (url: string) => void;
      let reject!: (error: Error) => void;
      const attempt: LoginAttempt = {
        state: 'pending', error: null,
        url: new Promise<string>((resolve, fail) => { open = resolve; reject = fail; }),
      };
      attempts.set(userId, attempt);
      void authenticate({ openBrowser: async (url: string) => open(url) }).then(apiKey => {
        if (attempts.get(userId) !== attempt) return;
        removeCredentials(userId);
        credentials.createCredential(userId, 'Compte Mistral', CREDENTIAL_TYPE, apiKey);
        attempt.state = 'connected';
      }).catch((error: Error) => {
        reject(error);
        if (attempts.get(userId) !== attempt) return;
        attempt.state = 'error';
        attempt.error = error.message;
      });
      return attempt.url;
    },

    logout(userId: number) {
      attempts.delete(userId);
      catalogs.delete(userId);
      removeCredentials(userId);
      return this.status(userId);
    },

    clearCatalogs: () => catalogs.clear(),

    createClient(userId: number) {
      const apiKey = key(userId);
      if (!apiKey) throw new AppError('Connectez-vous à Mistral depuis les paramètres.', { statusCode: 401, code: 'MISTRAL_NOT_CONNECTED' });
      const id = credentialId(userId);
      return createMistralClient(apiKey, id === undefined ? undefined : () => recordCredentialUse(id));
    },

    async listModels(userId: number | null, refresh = false): Promise<ModelList | null> {
      if (userId === null) return null;
      const apiKey = key(userId);
      if (!apiKey) {
        catalogs.delete(userId);
        return null;
      }

      const credential = createHash('sha256').update(apiKey).digest('hex');
      const cached = catalogs.get(userId);
      const now = Date.now();
      if (cached?.credential === credential && (cached.pending ||
        (cached.expiresAt > now && (!refresh || cached.refreshAfter > now)))) {
        return cached.result;
      }

      const entry = {
        credential, expiresAt: now + 600_000, refreshAfter: refresh ? now + 60_000 : 0, pending: true,
        result: Promise.resolve().then(async () => {
          const connection = await this.createClient(userId);
          try {
            return await connection.client.models.list(undefined, { timeoutMs: 5_000, retries: { strategy: 'none' } });
          } finally {
            await connection.close();
          }
        }).catch(() => {
          entry.expiresAt = Date.now() + 60_000;
          entry.refreshAfter = entry.expiresAt;
          return null;
        }).finally(() => { entry.pending = false; }),
      };
      catalogs.set(userId, entry);
      return entry.result;
    },

    async checkConnection(userId: number) {
      const connection = await this.createClient(userId);
      try {
        const response = await connection.client.chat.complete({
          model: 'mistral-small-latest', maxTokens: 32,
          messages: [{ role: 'user', content: 'Réponds uniquement : Connexion Mistral réussie.' }],
        });
        return { ok: true, response: response.choices?.[0]?.message?.content ?? '' };
      } catch {
        throw new AppError('Mistral n’a pas accepté la demande de vérification. Reconnectez votre compte.', { statusCode: 502, code: 'MISTRAL_CHECK_FAILED' });
      } finally {
        await connection.close();
      }
    },
  };
}

export const mistralSdkAuth = createMistralSdkAuthService();
