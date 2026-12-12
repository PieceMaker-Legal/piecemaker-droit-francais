export { catalogue, createCatalogue, findOperation, legalCatalogueMetadata } from './catalogue.js';
export type { Operation, OperationClassification, OperationOrigin } from './catalogue.js';
export { getProfileOperations, resolveOperation } from './profiles.js';
export type { ExecutionProfile, OperationAccess } from './profiles.js';
export { createDispatchSession, META_OPERATION_IDS } from './dispatch.js';
export type { DispatchCallOptions, DispatchMode, DispatchOutcome, DispatchRefusalReason, DispatchSession, DispatchSessionContext } from './dispatch.js';
export { createLegalAdapter, DICTIONNAIRE_JURIDIQUE_URI, validateLegalArguments } from './legal-adapter.js';
export type { LegalAdapter, LegalAdapterContext, LegalCallOptions, LegalCallOutcome, LegalJsonSchema, LegalToolContract, LegalValidation } from './legal-adapter.js';
