import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin } from '../server/agents';

export const deleteMacro = signedInFn({
  method: 'POST',
  description: 'Delete a macro',
})
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data: input, context }) => {
    await assertAdmin(context);
    await zite.macros.delete({ id: input.id });
    return { success: true };
  });
