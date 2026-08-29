/**
 * Chat view — mounts the chat component for a given lens.
 *
 * Loads the component's stylesheet once, then hands off to mountChat. The
 * agent comes from the route (cyber/safety preselect a lens) or defaults to
 * 'auto' so Artemis routes for herself.
 */

import { mountChat, mountExistingConversation } from '../../../components/chat/chat.js';
import { ensureStyle } from './style.js';
import { api } from '../../../js/api.js';

export async function render(container, arg = {}) {
  ensureStyle('/components/chat/chat.css');
  container.innerHTML = '';
  const params = new URLSearchParams(location.search);
  const conversationId = params.get('c');

  // Opening an existing conversation from history: load its messages first.
  if (conversationId) {
    try {
      const { conversation } = await api.getConversation(conversationId);
      mountExistingConversation(container, conversation);
      return;
    } catch {
      // Fall through to a fresh chat if it could not be loaded.
    }
  }

  mountChat(container, {
    agentId: arg.agent ?? params.get('agent') ?? 'auto',
    seed: params.get('q') ?? null,
  });
}
