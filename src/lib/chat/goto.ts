/** Opens a chat from anywhere in the app (a person's page, an answer from Mind), on one of its messages when given. */
export const GOTO_CHAT = "nod:open-chat";
export function goToChat(chatId: string, messageId?: string) {
  window.dispatchEvent(new CustomEvent(GOTO_CHAT, { detail: { chatId, messageId } }));
}
