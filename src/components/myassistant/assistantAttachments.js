export const acceptedAssistantFiles = '.pdf,.txt,.md,.csv,.xlsx,.png,.jpg,.jpeg,.webp';
export function assistantFileError(current, incoming) {
  if (current.length + incoming.length > 10) return 'Attach up to 10 files per message.';
  if (incoming.some(file => !file.size || file.size > 20 * 1024 * 1024 || !/\.(pdf|txt|md|csv|xlsx|png|jpe?g|webp)$/i.test(file.name))) return 'Choose non-empty PDF, TXT, Markdown, CSV, XLSX, PNG, JPG or WebP files up to 20 MB each.';
  return '';
}