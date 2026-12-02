import { pathToFileURL } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { createRelayServer, decisionFields, replyFields } from '../orchestrateur/client.mjs';

const text = z.string().min(1);
const threadId = text.optional().describe('Identifiant du fil. Seul le fil authentifié est accepté : un autre identifiant est refusé.');

export function createServer() {
  return createRelayServer('fil', {
    reply: ['Répond au tour du fil. Les fichiers et artifacts joints deviennent des livrables.', replyFields],
    ask_decision: ['Demande une décision pour le fil et avertit l’orchestrateur par un événement thread_decision.', decisionFields],
    message_orchestrator: ['Transmet un message du fil à l’orchestrateur par un événement thread_message.', { text: replyFields.text }],
    update_progress_checklist: ['Remplace la liste de progression visible du fil. Ses mises à jour ne publient aucun message.', {
      text: text.max(4000).describe('Un en-tête, puis une étape par ligne préfixée par ✓ (faite), ✱ (en cours) ou ○ (à faire).'),
      start_new: z.boolean().optional().describe('Vrai pour repartir d’une liste neuve.'),
    }],
    read_memory: ['Lit la mémoire du dossier du fil, sujet par sujet, avec sa révision.', {
      subject: text.optional().describe('Sujet de mémoire. Omettre pour la mémoire générale.'),
    }],
    write_memory: ['Remplace le texte d’un sujet de mémoire du dossier du fil si la révision est à jour. Les autres sujets ne changent pas.', {
      subject: text.optional().describe('Sujet de mémoire. Omettre pour la mémoire générale.'),
      text: z.string().describe('Texte complet du sujet.'),
      revision: z.number().int().nonnegative().describe('Révision renvoyée par read_memory.'),
    }],
    rename_thread: ['Renomme le fil.', { title: text.describe('Titre court du fil.') }],
    set_thread_resolved: ['Marque le fil comme terminé, ou le remet en relecture.', {
      resolved: z.boolean().describe('Vrai pour terminer le fil, faux pour le rouvrir.'),
    }],
    set_thread_reminder: ['Programme un rappel pour le fil, ou l’annule.', {
      days: z.number().int().min(0).max(30).describe('Délai en jours, de 0 à 30. Zéro annule le rappel.'), thread_id: threadId,
    }],
    no_reply_needed: ['Termine le tour sans transmettre de réponse au projet. Une réponse ou un livrable déjà envoyé reste transmis.', {
      reason: z.enum(['nothing_to_add', 'not_for_me', 'asked_to_be_quiet']).optional().describe('Rien à ajouter, message destiné à un autre agent ou demande de silence.'),
    }],
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await createServer().connect(new StdioServerTransport());
}
