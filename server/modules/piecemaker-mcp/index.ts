export { catalogue, createCatalogue, findOperation, legalCatalogueMetadata } from './catalogue.js';
export type { Operation, OperationClassification, OperationOrigin } from './catalogue.js';
export { getProfileOperations, resolveOperation } from './profiles.js';
export type { ExecutionProfile, OperationAccess } from './profiles.js';
export {
  canonicalHookFields,
  identityOfOperation,
  isFeatureRunIdentity,
  isLegalReaderIdentity,
  isLegalSearchIdentity,
  legalSourceIdOf,
  META_OPERATION_IDS,
  parseToolName,
  resolveCallIdentity,
  UNIFIED_SERVER_NAME,
} from './identity.js';
export type { CallIdentity, CallIdentityContext, DispatchMode, MetaOperationId } from './identity.js';
export { createDispatchSession } from './dispatch.js';
export type { DispatchCallOptions, DispatchOutcome, DispatchRefusalReason, DispatchSession, DispatchSessionContext } from './dispatch.js';
export { createLegalAdapter, DICTIONNAIRE_JURIDIQUE_URI, validateLegalArguments } from './legal-adapter.js';
export type { LegalAdapter, LegalAdapterContext, LegalCallOptions, LegalCallOutcome, LegalJsonSchema, LegalToolContract, LegalValidation } from './legal-adapter.js';
export {
  DEFAULT_SEARCH_LIMIT,
  MAX_DESCRIBE_OPERATIONS,
  MAX_SEARCH_LIMIT,
  describeOperations,
  operationAnnotations,
  operationDescription,
  operationInputSchema,
  searchOperations,
} from './discovery.js';
export type { DescribedOperation, DiscoveryDescribeOutcome, DiscoveryEntry, DiscoverySearchOutcome } from './discovery.js';
export { resolveUnifiedSession, unifiedDispatchContext } from './session.js';
export type {
  UnifiedRoleFailure,
  UnifiedSessionRefusalReason,
  UnifiedSessionAuthority,
  UnifiedSessionContext,
  UnifiedSessionOutcome,
  UnifiedSessionRefusal,
  UnifiedSessionRequest,
} from './session.js';
export { createUnifiedServer, runUnifiedServer, UNIFIED_SERVER_VERSION } from './server.js';
export type { UnifiedServer, UnifiedServerLaunch, UnifiedServerMode } from './server.js';
