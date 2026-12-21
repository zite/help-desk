/** Where a queue, or a ticket open inside it, lives: `/inbox/<queue>` or `/inbox/<queue>/<ticketId>`. */
export const inboxLink = (queue: string, ticketId?: string) => ({
  to: '/inbox/$queue/{-$ticketId}' as const,
  params: { queue, ticketId },
});

/** The knowledge base's `?category=<id>`, read as text whatever the URL holds. */
export const categorySearch = (search: Record<string, unknown>): { category?: string } =>
  search.category == null || search.category === '' ? {} : { category: String(search.category) };
