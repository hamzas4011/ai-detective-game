/** Shared by the browser and the server. */
/** Each suspect can be asked this many questions, so no one is left out. */
export const QUESTIONS_PER_SUSPECT = 3
export const MAX_QUESTION_LENGTH = 300
export const MAX_REPLY_LENGTH = 2000
/** A whole conversation with one suspect: every question and its reply. */
export const MAX_MESSAGES = QUESTIONS_PER_SUSPECT * 2
/** Only the latest messages are sent to Claude in full, to keep the cost low. */
export const MAX_HISTORY = 10
