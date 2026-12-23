import { z } from 'zod';
import { decisionFields, replyFields } from '../orchestrateur/relay-fields.mjs';

const text = z.string().trim().min(1);

export const threadToolContracts = {
    reply: ['Reply to the coordinator during an active turn. A new reply in the same turn replaces the previous reply. Each attached file or artifact becomes a deliverable that the lawyer reviews. It stays a deliverable when a new reply replaces the first. Links do not become deliverables.', replyFields],
    ask_decision: ['Ask the coordinator for a decision, even outside a turn. Ask each question once. The call returns only decision_id. The thread receives the selected label or a withdrawal notice in a later message.', decisionFields],
    message_orchestrator: ['Send a message to the coordinator, even outside a turn. Ask for a new thread or pass on information that another thread needs. Use reply for the answer to the current turn and for attachments. This call does not end the turn. It returns only your own thread_id, not an answer or a new thread.', { text: text.describe('Write the message for the coordinator.') }],
    update_progress_checklist: ['Each call replaces the full checklist. Include all your steps each time, even if only one step changed. The lawyer sees the checklist in the thread card. This call sends no message.', {
      text: text.max(4000).describe('Write a header line. Then write one step per line. Start each step with ✓ (done), ✱ (in progress) or ○ (to do). Use at most 4000 characters.'),
    }],
    read_memory: ['Read one subject from the memory of your case folder. The result also lists up to 50 subject names. Revision 0 means that the subject does not exist yet. To write this subject, give this revision to write_memory.', {
      subject: text.optional().describe('Use a name from subjects.names. Omit subject for the general memory. Use lowercase letters, digits and hyphens. Use at most 64 characters.'),
    }],
    write_memory: ['Replace the full text of one subject in the memory of your case folder. Read the subject first. The old text is lost. Keep the text that is still valid. Other subjects do not change.', {
      subject: text.optional().describe('Use lowercase letters without accents, digits and hyphens. Start with a letter or a digit. Use at most 64 characters. Omit subject for the general memory.'),
      text: z.string().describe('Give the full new text of the subject. Use at most 60000 characters. An empty string clears the text.'),
      revision: z.number().int().nonnegative().describe('Give the revision that read_memory returned for this subject. Use revision 0 to create a subject.'),
    }],
    rename_thread: ['Change the title of your own thread. The lawyer sees the title in the list of threads.', {
      title: z.string().max(80).refine(value => !/[\r\n\u2028\u2029]/.test(value), 'must be one line').trim().min(1).describe('Name the work in one short line. Use at most 80 characters.'),
    }],
    set_thread_resolved: ['Mark your own thread as finished or open it again. Use true only when the work has ended and you owe nothing more. Keep the thread open while the lawyer must still review an output. This call does not end the turn or send a message. During a turn, the state changes only at the end of the turn. The state becomes done for true and review_ready for false. Outside a turn, the state changes immediately. A new message opens the thread again.', {
      resolved: z.boolean().describe('Use true to finish the thread or false to open it again.'),
    }],
    set_thread_reminder: ['Set a reminder for your own thread. A new reminder replaces the previous reminder. When the reminder is due, the coordinator receives only the thread title. The reminder does not start your thread. The coordinator can then send you a message. Before you end this turn, tell the coordinator what to check. Use message_orchestrator or reply.', {
      days: z.number().int().min(0).max(30).describe('Give the number of days from now. Use a whole number from 1 to 30. Use 0 to cancel the reminder.'),
    }],
    no_reply_needed: ['Call this tool if you owe no reply for this turn. The coordinator does not receive your last answer. This call does not end the turn. After this call, end your turn. Do no more work and write no more text. The coordinator still receives any message you send with the reply tool.', {
      reason: z.enum(['nothing_to_add', 'not_for_me', 'asked_to_be_quiet']).optional().describe('Optional. nothing_to_add: Nothing to add. not_for_me: The message is for another agent. asked_to_be_quiet: The user or the coordinator asked for silence.'),
    }],
};
