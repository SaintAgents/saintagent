export const screenControlUnavailable = 'Assistant navigation wasn’t enabled for this request. You can still get step-by-step guidance and make the clicks yourself.';

export function assistantWorkflowIntent(text) {
  const request = text.trim();
  if (/^(?:(?:please|can you|could you|would you|will you|i want you to)\s+)*(?:take (?:the wheel|control)(?=$|\s|[.,!?])|drive(?:\s+(?:it|this|the workflow|for me|and\s+\w+))?(?=$|[.,!?])|click through(?:\s|[.,!?]|$))/i.test(request)) {
    return 'screen_control';
  }
  if (/^(?:(?:please|can you|could you|would you|will you)\s+)*(?:walk me through|guide me through|show me how|tell me how)\b/i.test(request)) {
    return 'guided_instructions';
  }
  return undefined;
}