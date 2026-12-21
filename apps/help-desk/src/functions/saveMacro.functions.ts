import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertAdmin } from '../server/agents';
import { ensureTags } from '../server/patch';
import { tagName } from '../server/settings';
import { joinTags } from '../server/util';

export const saveMacro = signedInFn({
  method: 'POST',
  description: 'Create or edit a macro: its reply text and the status, priority and tags it applies',
})
  .validator(z.object({
    id: z.string().optional(),
    title: z.string().trim().min(1, 'Give the macro a title').max(120),
    body: z.string().max(10000),
    setStatus: z.enum(['New', 'Open', 'Pending', 'On hold', 'Solved', 'Closed']).nullable(),
    setPriority: z.enum(['Urgent', 'High', 'Normal', 'Low']).nullable(),
    addTags: z.array(tagName).max(20),
  }))
  .handler(async ({ data: input, context }) => {
    await assertAdmin(context);
    if (!input.body.trim() && !input.setStatus && !input.setPriority && input.addTags.length === 0) {
      throw new ZiteError('A macro needs reply text or at least one action', 'BAD_REQUEST');
    }
    const record = {
      title: input.title,
      body: input.body,
      setStatus: input.setStatus ?? '',
      setPriority: input.setPriority ?? '',
      addTags: joinTags(input.addTags),
    };
    await ensureTags(input.addTags);
    if (input.id) {
      const existing = await zite.macros.findOne({ id: input.id });
      if (!existing) throw new ZiteError('That macro no longer exists', 'NOT_FOUND');
      await zite.macros.update({ id: input.id, record });
      return { id: input.id };
    }
    const created = await zite.macros.create({ record: { ...record, uses: 0 } });
    return { id: created.id };
  });

export type SaveMacroInputType = NonNullable<Parameters<typeof saveMacro>[0]>['data'];
