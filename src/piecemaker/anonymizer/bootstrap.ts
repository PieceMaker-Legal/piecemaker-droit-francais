/**
 * Module à effet de bord, sur le modèle de `import '@/modules/i18n'` : il permet
 * à `src/main.tsx` de n'accueillir qu'une seule ligne d'import, sans appel ni
 * variable — le plus petit ajout possible dans un fichier upstream.
 */

import { startIdentityHighlighting } from '@/piecemaker/anonymizer';
import { startPluginsReloadAfterLogin } from '@/piecemaker/auth/reloadPluginsAfterLogin';
import { startDocumentVerificationHighlighting } from '@/piecemaker/anonymizer/documentVerifier';
import { startCitationPanel } from '@/piecemaker/citations/bootstrap';
import { startLibraryDocumentViewer } from '@/piecemaker/library/bootstrap';
import { startShellEnvironmentWarning } from '@/piecemaker/shell-environment/bootstrap';
import { startFileLinks } from '@/piecemaker/chat/fileLinks';
import { startActivitySteps } from '@/piecemaker/chat/activitySteps';
import { startScrollAnchoring } from '@/piecemaker/chat/scrollAnchoring';
import { startChatPicks } from '@/modules/piecemaker-chat-picks';
import '@/piecemaker/sidebar-anonymization/bootstrap';
import '@/piecemaker/plugin-injections/bootstrap';
import '@/piecemaker/theme.css';

startIdentityHighlighting();
const stopDocumentVerificationHighlighting = startDocumentVerificationHighlighting();
const stopCitationPanel = startCitationPanel();
const stopLibraryDocumentViewer = startLibraryDocumentViewer();
const stopPluginsReloadAfterLogin = startPluginsReloadAfterLogin();
const stopShellEnvironmentWarning = startShellEnvironmentWarning();
const stopFileLinks = startFileLinks();
const stopActivitySteps = startActivitySteps();
const stopScrollAnchoring = startScrollAnchoring();
const stopChatPicks = startChatPicks();
if (import.meta.hot) import.meta.hot.dispose(() => { stopDocumentVerificationHighlighting(); stopCitationPanel(); stopLibraryDocumentViewer(); stopPluginsReloadAfterLogin(); stopShellEnvironmentWarning(); stopFileLinks(); stopScrollAnchoring(); stopActivitySteps(); stopChatPicks(); });
