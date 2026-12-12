import path from 'node:path';

import { createUnifiedServer, resolveUnifiedSession, unifiedDispatchContext } from '@/modules/piecemaker-mcp/index.js';
import type {
  DispatchSessionContext,
  UnifiedServer,
  UnifiedServerMode,
  UnifiedSessionAuthority,
  UnifiedSessionContext,
  UnifiedSessionRefusal,
  UnifiedSessionRequest,
} from '@/modules/piecemaker-mcp/index.js';
import { findApplicationRoot, getModuleDirectory } from '@/shared/utils.js';

export type UnifiedMcpLaunch = UnifiedSessionRequest & {
  mode?: UnifiedServerMode;
  legalServerScript?: string;
};

export type UnifiedMcpFacade =
  | { ok: true; facade: UnifiedServer; context: UnifiedSessionContext; dispatchContext: DispatchSessionContext }
  | UnifiedSessionRefusal;

export type UnifiedMcpServerDeclaration =
  | { ok: true; server: { transport: 'stdio'; command: string; args: string[]; cwd: string; env: Record<string, string> } }
  | UnifiedSessionRefusal;

export type UnifiedMcpRuntime = {
  legalServerScript: string;
  serverScript: string;
  startFacade(launch: UnifiedMcpLaunch): UnifiedMcpFacade;
  serverDeclaration(launch: UnifiedMcpLaunch): UnifiedMcpServerDeclaration;
};

export function createUnifiedMcpRuntime(options: { authority: UnifiedSessionAuthority; applicationRoot?: string }): UnifiedMcpRuntime {
  const applicationRoot = options.applicationRoot ?? findApplicationRoot(getModuleDirectory(import.meta.url));
  const legalServerScript = path.join(applicationRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'legifrance', 'server.mjs');
  const serverScript = path.join(applicationRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'unified', 'server.mjs');
  return {
    legalServerScript,
    serverScript,
    startFacade(launch) {
      const session = resolveUnifiedSession(launch, options.authority);
      if (!session.ok) return session;
      const dispatchContext: DispatchSessionContext = {
        ...unifiedDispatchContext(session.context),
        legalServerScript: launch.legalServerScript ?? legalServerScript,
      };
      return {
        ok: true,
        facade: createUnifiedServer({ mode: launch.mode ?? 'native', context: dispatchContext }),
        context: session.context,
        dispatchContext,
      };
    },
    serverDeclaration(launch) {
      const session = resolveUnifiedSession(launch, options.authority);
      if (!session.ok) return session;
      const port = process.env.SERVER_PORT || process.env.PORT || '';
      const env: Record<string, string> = {};
      if (port) env.PIECEMAKER_APP_PORT = port;
      return {
        ok: true,
        server: {
          transport: 'stdio',
          command: 'node',
          args: [serverScript, '--profile', session.context.profile, '--mode', launch.mode ?? 'native'],
          cwd: session.context.caseRoot,
          env,
        },
      };
    },
  };
}
