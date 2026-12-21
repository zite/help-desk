import { CaretDown, ChatText, Lightning, LockSimple, PaperPlaneRight } from '@phosphor-icons/react';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StatusGlyph } from '../../glyphs';
import { firstName } from '../../lib/format';
import type { Macro, TicketPatch } from '../../lib/types';
import { useWorkspace } from '../../lib/workspace';
import { Button } from '../../ui/Button';
import { cn } from '../../ui/cn';
import { Textarea } from '../../ui/Form';
import { Kbd } from '../../ui/Kbd';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuTrigger } from '../../ui/Menu';
import { OptionPicker } from '../../ui/OptionPicker';

export type ComposerMode = 'Reply' | 'Note';
export type ComposerHandle = { focus: (mode: ComposerMode) => void; openMacros: () => void };

type Draft = { body: string; mode: ComposerMode; macro: Macro | null };

/** Drafts survive switching between tickets, so J/K never loses a half-written reply. */
const drafts = new Map<string, Draft>();

export const Composer = forwardRef<
  ComposerHandle,
  {
    ticketId: string;
    customerName: string;
    status: string;
    disabled?: boolean;
    onSend: (vars: { body: string; kind: ComposerMode; patch?: TicketPatch; macroId?: string }) => void;
  }
>(function Composer({ ticketId, customerName, status, disabled, onSend }, ref) {
  const ws = useWorkspace();
  const [draft, setDraft] = useState<Draft>(() => drafts.get(ticketId) ?? { body: '', mode: 'Reply', macro: null });
  const [expanded, setExpanded] = useState(Boolean(draft.body));
  const [macrosOpen, setMacrosOpen] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const d = drafts.get(ticketId) ?? { body: '', mode: 'Reply' as const, macro: null };
    setDraft(d);
    setExpanded(Boolean(d.body));
  }, [ticketId]);

  const update = (next: Partial<Draft>) =>
    setDraft(prev => {
      const d = { ...prev, ...next };
      drafts.set(ticketId, d);
      return d;
    });

  const focus = (mode: ComposerMode) => {
    update({ mode });
    setExpanded(true);
    requestAnimationFrame(() => input.current?.focus());
  };

  useImperativeHandle(ref, () => ({ focus, openMacros: () => (setExpanded(true), setMacrosOpen(true)) }));

  const applyMacro = (m: Macro) => {
    const text = m.body.replace(/\{\{\s*first_name\s*\}\}/g, firstName(customerName) || 'there');
    update({ body: draft.body.trim() ? `${draft.body.trimEnd()}\n\n${text}` : text, macro: m, mode: 'Reply' });
    requestAnimationFrame(() => input.current?.focus());
  };

  const send = (status?: TicketPatch['status']) => {
    const body = draft.body.trim();
    if (!body || disabled) return;
    const patch: TicketPatch = {};
    const m = draft.mode === 'Reply' ? draft.macro : null;
    if (m?.setPriority) patch.priority = m.setPriority as TicketPatch['priority'];
    if (m?.addTags.length) patch.addTags = m.addTags;
    const target = status ?? (m?.setStatus as TicketPatch['status'] | undefined);
    if (target) patch.status = target;
    onSend({ body, kind: draft.mode, patch: Object.keys(patch).length ? patch : undefined, macroId: m?.id });
    drafts.delete(ticketId);
    setDraft({ body: '', mode: draft.mode, macro: null });
    setExpanded(false);
    input.current?.blur();
  };

  const note = draft.mode === 'Note';

  if (!expanded) {
    return (
      <div className="border-t border-line bg-card px-5 py-3 sm:px-8">
        <button
          type="button"
          onClick={() => focus('Reply')}
          disabled={disabled}
          className="flex h-11 w-full items-center gap-3 rounded-lg border border-line bg-paper px-4 text-left text-body text-ink-3 transition-colors hover:border-line-strong hover:text-ink-2 disabled:opacity-60"
        >
          <ChatText size={18} />
          <span className="flex-1">{disabled ? 'This ticket is closed' : `Reply to ${firstName(customerName) || 'the customer'}…`}</span>
          <span className="hidden items-center gap-2 text-meta sm:flex">
            <Kbd>R</Kbd> reply <Kbd>N</Kbd> note
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-line bg-card px-5 pb-4 pt-3 sm:px-8">
      <div
        className={cn(
          'rounded-lg border shadow-hairline transition-colors focus-within:ring-[3px]',
          note ? 'border-note-line bg-note focus-within:ring-note-line/60' : 'border-control bg-card focus-within:border-accent focus-within:ring-accent/15',
        )}
      >
        <div className="flex items-center gap-1 px-2 pt-2">
          {(['Reply', 'Note'] as const).map(mode => (
            <button
              key={mode}
              type="button"
              onClick={() => focus(mode)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-ui font-medium transition-colors',
                draft.mode === mode
                  ? mode === 'Note'
                    ? 'bg-note-line/50 text-note-ink'
                    : 'bg-sunken text-ink'
                  : 'text-ink-3 hover:bg-hover hover:text-ink',
              )}
            >
              {mode === 'Note' ? <LockSimple size={15} weight="bold" /> : <ChatText size={15} />}
              {mode === 'Note' ? 'Internal note' : 'Reply'}
            </button>
          ))}
          <span className="ml-1 truncate text-meta text-ink-3">{note ? 'Only your team can see this' : `To ${customerName}`}</span>
          <div className="ml-auto">
            <OptionPicker
              open={macrosOpen}
              onOpenChange={setMacrosOpen}
              value={draft.macro?.id ?? null}
              onChange={id => {
                const m = ws.macroById.get(id as string);
                if (m) applyMacro(m);
              }}
              title="Macros"
              placeholder="Search macros…"
              emptyText="No macros yet. Add them in Settings."
              align="end"
              side="top"
              width={340}
              options={ws.macros.map(m => ({
                value: m.id,
                label: m.title,
                keywords: [m.body.slice(0, 120)],
                hint: m.setStatus ? `→ ${m.setStatus}` : undefined,
              }))}
              trigger={
                <Button variant="ghost" size="xs" leading={<Lightning size={15} />}>
                  Macros <Kbd tone="bare">M</Kbd>
                </Button>
              }
            />
          </div>
        </div>
        <div className="px-3.5 pb-1 pt-1.5">
          <Textarea
            ref={input}
            bare
            minRows={4}
            maxHeight={320}
            value={draft.body}
            placeholder={note ? 'Add a note for your team. Mention context the customer shouldn’t see.' : 'Write your reply. Markdown works.'}
            onChange={e => update({ body: e.target.value })}
            onKeyDown={e => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                send(e.shiftKey && !note ? 'Solved' : undefined);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                (e.target as HTMLTextAreaElement).blur();
                if (!draft.body.trim()) setExpanded(false);
              }
            }}
          />
        </div>
        <div className="flex items-center gap-2 px-2.5 pb-2.5">
          {draft.macro && !note && (
            <span className="inline-flex h-7 items-center gap-1.5 truncate rounded-sm bg-sunken px-2 text-meta text-ink-2">
              <Lightning size={13} /> {draft.macro.title}
              <button type="button" className="text-ink-3 hover:text-ink" aria-label="Forget macro actions" onClick={() => update({ macro: null })}>
                ×
              </button>
            </span>
          )}
          <span className="ml-auto hidden items-center gap-1.5 text-meta text-ink-3 md:flex">
            <Kbd keys="mod+enter" /> send{!note && <> · <Kbd keys="mod+shift+enter" /> send and solve</>}
          </span>
          {note ? (
            <Button variant="secondary" size="sm" onClick={() => send()} disabled={!draft.body.trim()} leading={<LockSimple size={15} weight="bold" />}>
              Add note
            </Button>
          ) : (
            <div className="flex items-center">
              <Button
                variant="primary"
                size="sm"
                className="rounded-r-none"
                onClick={() => send()}
                disabled={!draft.body.trim() || disabled}
                leading={<PaperPlaneRight size={15} weight="fill" />}
              >
                Send
              </Button>
              <Menu>
                <MenuTrigger asChild>
                  <Button variant="primary" size="sm" icon aria-label="Send and set status" className="rounded-l-none border-l border-on-accent/25" disabled={!draft.body.trim() || disabled}>
                    <CaretDown size={13} weight="bold" />
                  </Button>
                </MenuTrigger>
                <MenuContent align="end" side="top">
                  <MenuLabel>Send and set status</MenuLabel>
                  {(['Pending', 'Solved', 'On hold', 'Open'] as const).map(s => (
                    <MenuItem key={s} icon={<StatusGlyph status={s} />} onSelect={() => send(s)} hint={s === 'Pending' ? 'Default' : s === status ? 'Current' : undefined}>
                      Send as {s}
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
