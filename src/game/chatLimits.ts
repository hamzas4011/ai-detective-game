/** Shared by the browser and the server. */
export const MAX_QUESTIONS = 30
export const MAX_QUESTION_LENGTH = 300
export const MAX_REPLY_LENGTH = 2000
/** A whole conversation: every question and its reply. */
export const MAX_MESSAGES = MAX_QUESTIONS * 2
/** Only the latest messages are sent to Claude in full, to keep the cost low. */
export const MAX_HISTORY = 10
