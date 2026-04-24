import { apiRequest } from './api';

export function fetchConversation(token, otherUserId) {
  return apiRequest(`/api/messages/conversations/${otherUserId}`, { token });
}

