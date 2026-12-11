export const STUDIO_INLINE_PROMPT_LIMIT = 5000

export function studioPromptLength(prompt) {
  return Array.from(prompt).length
}

export function studioPromptUsesAttachment(prompt) {
  return typeof prompt === 'string' && prompt.length > STUDIO_INLINE_PROMPT_LIMIT &&
    studioPromptLength(prompt) > STUDIO_INLINE_PROMPT_LIMIT
}

export function studioPromptRequest(request, fields = ['prompt']) {
  const longFields = fields.filter(field => studioPromptUsesAttachment(request[field]))
  if (!longFields.length) return request

  const body = { ...request }
  for (const field of longFields) {
    body[`${field}Attachment`] = { name: 'prompt.txt', type: 'text/plain', text: request[field] }
    body[field] = ''
  }
  return body
}
