import type { ProviderModelOption } from '@/shared/types.js';

type VibeModelPreset = {
  name: string;
  provider: string;
  alias: string;
  display_name: string;
  adjustableReasoning: boolean;
};

export const VIBE_MODEL_PRESETS: readonly VibeModelPreset[] = [
  { name: 'mistral-large-4', provider: 'mistral', alias: 'mistral-large-4', display_name: 'Mistral Large 4', adjustableReasoning: true },
  { name: 'zai-glm-5-3', provider: 'mistral', alias: 'glm-5.3', display_name: 'Z.ai GLM 5.3', adjustableReasoning: false },
  { name: 'zai-glm-5-2', provider: 'mistral', alias: 'glm-5.2', display_name: 'Z.ai GLM 5.2', adjustableReasoning: false },
  { name: 'mistral-vibe-cli-latest', provider: 'mistral', alias: 'mistral-medium-3.5', display_name: 'Mistral Medium 3.5', adjustableReasoning: true },
  { name: 'mistral-small-latest', provider: 'mistral', alias: 'mistral-small', display_name: 'Mistral Small', adjustableReasoning: false },
];

export const VIBE_REASONING_EFFORT: NonNullable<ProviderModelOption['effort']> = {
  default: 'high',
  values: [
    { value: 'none', description: 'Minimal thinking, no reasoning trace.' },
    { value: 'high', description: 'Full reasoning before answering.' },
  ],
};

const REQUIRES_DEFAULT_TEMPERATURE = /^mistral-5-flash(?:-|$)/;

const VIBE_THINKING_BY_EFFORT: Record<string, string> = { none: 'low', high: 'high' };

export function vibeModelOption(alias: string, label: string, description?: string): ProviderModelOption {
  const preset = VIBE_MODEL_PRESETS.find((candidate) => candidate.alias === alias);
  return {
    value: alias,
    label,
    ...(description ? { description } : {}),
    ...(preset?.adjustableReasoning ? { effort: VIBE_REASONING_EFFORT } : {}),
  };
}

/**
 * Vibe only runs models its config declares. A model Mistral lists but no
 * preset names (Mistral 5 Flash, Nano…) is declared under its own id, so
 * VIBE_ACTIVE_MODEL never falls back silently to Vibe's active model.
 */
export function buildVibeModelsEnvironment(selectedAlias?: string, effort?: string): string {
  const thinking = effort ? VIBE_THINKING_BY_EFFORT[effort] : undefined;
  const models = Object.fromEntries(VIBE_MODEL_PRESETS.map(({ adjustableReasoning, ...model }) => [
    model.alias,
    adjustableReasoning && thinking && model.alias === selectedAlias ? { ...model, thinking } : model,
  ]));
  if (selectedAlias && selectedAlias !== 'local' && !models[selectedAlias]) {
    models[selectedAlias] = { name: selectedAlias, provider: 'mistral', alias: selectedAlias, display_name: selectedAlias, ...(REQUIRES_DEFAULT_TEMPERATURE.test(selectedAlias) ? { temperature: 1 } : {}) };
  }
  return JSON.stringify(models);
}
