import { createProviderModelsService } from '@/modules/providers/services/provider-models.service.js';
import type { ProviderModelOption } from '@/shared/types.js';

import { mistralSdkAuth } from './auth.service.js';
import { mistralModelAliases } from './subagents.js';

export const MISTRAL_STATIC_MODELS = {
  OPTIONS: [
    { value: 'mistral-medium-latest', label: 'Mistral Medium' },
    { value: 'mistral-small-latest', label: 'Mistral Small' },
    { value: 'mistral-large-latest', label: 'Mistral Large' },
    { value: 'devstral-latest', label: 'Devstral' },
    { value: 'glm-5.3', label: 'Z.ai GLM 5.3' },
  ],
  DEFAULT: 'mistral-medium-latest',
};

export async function mistralCatalog(userId: number | null, refresh = false) {
  const listed = await mistralSdkAuth.listModels(userId, refresh);
  const fallback = !listed?.data;
  const { DEFAULT } = MISTRAL_STATIC_MODELS;
  const now = Date.now();
  const known = (listed?.data ?? []).filter(card => card.type === 'base' || card.type === 'fine-tuned');
  const eligible = new Map(known.filter(card =>
    card.id.trim() && !card.internal && !(card.type === 'fine-tuned' && card.archived)
    && card.capabilities.completionChat && card.capabilities.functionCalling
    && (!card.deprecation || card.deprecation.getTime() > now),
  ).map(card => [card.id, card]));
  const unavailable = new Set(known.filter(card => !eligible.has(card.id)).map(card => card.id));
  const advertisedAliases = new Set([...eligible.values()].flatMap(card => (card.aliases ?? []).filter(alias => alias !== card.id)));
  const options = new Map<string, ProviderModelOption & { aliases: string[] }>();
  const represented = new Set<string>();
  const cards = [...eligible.values()].sort((a, b) =>
    Number(advertisedAliases.has(a.id)) - Number(advertisedAliases.has(b.id))
    || Number(a.id.endsWith('-latest')) - Number(b.id.endsWith('-latest')) || a.id.localeCompare(b.id));

  for (const card of cards) {
    if (represented.has(card.id)) continue;
    const ids = new Set([card.id, ...(card.aliases ?? []).filter(alias =>
      alias && !unavailable.has(alias) && !represented.has(alias)
      && (!Object.hasOwn(mistralModelAliases, alias) || mistralModelAliases[alias] === card.id))]);
    const value = ids.has(DEFAULT) ? DEFAULT : card.id;
    const localAliases = Object.entries(mistralModelAliases)
      .filter(([, apiId]) => ids.has(apiId)).map(([alias]) => alias);
    for (const id of ids) represented.add(id);
    const description = card.deprecation
      ? `Déprécié. Retrait annoncé le ${card.deprecation.toISOString().slice(0, 10)}.`
      : undefined;
    options.set(value, {
      value, label: card.name?.trim() || card.id,
      aliases: [...new Set([...ids, ...localAliases])].filter(alias => alias !== value),
      ...(description ? { description } : {}),
    });
  }

  const dynamic = [...options.values()].sort((a, b) => Number(b.value === DEFAULT) - Number(a.value === DEFAULT)
    || a.label.localeCompare(b.label, 'fr') || a.value.localeCompare(b.value));
  const predefined = fallback ? MISTRAL_STATIC_MODELS : { OPTIONS: dynamic, DEFAULT: dynamic[0]?.value ?? '' };
  const merged = await createProviderModelsService({
    resolveProvider: () => ({ models: {
      getSupportedModels: async () => predefined,
      getCurrentActiveModel: async () => ({ model: predefined.DEFAULT }),
    } }),
  }).getProviderModels('mistral');
  const onlyCustom = merged.CUSTOM_MODELS_ONLY && merged.OPTIONS.some(option => option.isCustom);
  return {
    ...merged,
    DEFAULT: merged.DEFAULT || merged.OPTIONS[0]?.value || '',
    OPTIONS: merged.OPTIONS.map(option => ({
      ...option,
      ...(option.isCustom ? {} : {
        aliases: options.get(option.value)?.aliases ?? Object.entries(mistralModelAliases)
          .filter(([, apiId]) => apiId === (mistralModelAliases[option.value] ?? option.value))
          .flatMap(([alias, apiId]) => [alias, apiId]).filter(id => id !== option.value),
      }),
    })),
    ...(fallback && !onlyCustom ? { warning: 'Catalogue Mistral de secours. La disponibilité des modèles reste à vérifier.' } : {}),
  };
}
