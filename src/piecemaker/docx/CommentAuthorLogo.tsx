import { MCP_PROVIDER_NAMES } from '@/shared/constants';
import { LLMProviderLogo } from '@/shared/ui/LLMProviderLogo';

const AI_PROVIDERS = ['claude', 'codex', 'mistral'] as const;
type AiProvider = (typeof AI_PROVIDERS)[number];

export function aiProvider(author: string): AiProvider | null {
  const name = author.trim().toLowerCase();
  return AI_PROVIDERS.find((provider) => MCP_PROVIDER_NAMES[provider].toLowerCase() === name) ?? null;
}

export function CommentAuthor({ author }: { author: string }) {
  const provider = aiProvider(author);
  return (
    <strong className="flex items-center gap-1 text-xs">
      {provider && <LLMProviderLogo provider={provider} className="h-3.5 w-3.5" />}
      {author}
    </strong>
  );
}
