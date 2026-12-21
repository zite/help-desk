import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getMe } from '../server/agents';

export const saveMySignature = signedInFn({
  method: 'POST',
  description: 'Change the signed-in agent’s reply signature',
})
  .validator(z.object({ signature: z.string().max(2000, 'Keep your signature under 2,000 characters') }))
  .handler(async ({ data: input, context }) => {
    const me = await getMe(context);
    const signature = input.signature.trim();
    await zite.agents.update({ id: me.id, record: { signature } });
    return { signature };
  });
