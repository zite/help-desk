import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { loadRequestDetail } from '../server/requests';

export const getMyRequest = signedInFn({
  method: 'GET',
  description: 'One of the signed-in customer’s requests with its public conversation. 404 when missing or not theirs.',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => ({ request: await loadRequestDetail(context, input.id) }));

export type GetMyRequestOutputType = Awaited<ReturnType<typeof getMyRequest>>;
