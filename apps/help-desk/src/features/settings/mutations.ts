import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { deleteMacro } from '../../functions/deleteMacro.functions';
import { deleteTag } from '../../functions/deleteTag.functions';
import { deleteTeam } from '../../functions/deleteTeam.functions';
import { deleteView } from '../../functions/deleteView.functions';
import { getTagUsage, type GetTagUsageOutputType } from '../../functions/getTagUsage.functions';
import { reorderViews } from '../../functions/reorderViews.functions';
import { saveAgent, type SaveAgentInputType } from '../../functions/saveAgent.functions';
import { saveMacro, type SaveMacroInputType } from '../../functions/saveMacro.functions';
import { saveMySignature } from '../../functions/saveMySignature.functions';
import { saveSettings, type SaveSettingsInputType } from '../../functions/saveSettings.functions';
import { saveSlaPolicy, type SaveSlaPolicyInputType } from '../../functions/saveSlaPolicy.functions';
import { saveTag, type SaveTagInputType } from '../../functions/saveTag.functions';
import { saveTeam, type SaveTeamInputType } from '../../functions/saveTeam.functions';
import { saveView, type SaveViewInputType } from '../../functions/saveView.functions';
import { errorMessage } from '../../lib/errors';
import { qk } from '../../lib/queries';
import type { Workspace } from '../../lib/types';

export const settingsKeys = {
  tagUsage: ['settings', 'tag-usage'] as const,
};

export function useTagUsage() {
  return useQuery({ queryKey: settingsKeys.tagUsage, queryFn: () => getTagUsage({ data: {} }), staleTime: 30_000 });
}

export const tmpId = () => `tmp-${Math.random().toString(36).slice(2, 10)}`;

type Usage = GetTagUsageOutputType['usage'];

/** Swap a temporary id for the real one wherever it appears in the workspace cache. */
function swapId(qc: QueryClient, from: string, to: string) {
  qc.setQueryData<Workspace>(qk.bootstrap, ws => {
    if (!ws) return ws;
    const swap = <T extends { id: string }>(list: T[]) => list.map(x => (x.id === from ? { ...x, id: to } : x));
    return { ...ws, agents: swap(ws.agents), teams: swap(ws.teams), tags: swap(ws.tags), macros: swap(ws.macros), views: swap(ws.views), slaPolicies: swap(ws.slaPolicies) };
  });
}

/**
 * Every settings write follows one shape: patch the workspace cache now, roll
 * back with a toast if the server says no, then refetch quietly.
 */
function useWorkspaceWrite<V, R>(opts: {
  mutationFn: (v: V) => Promise<R>;
  patch: (ws: Workspace, v: V) => Workspace;
  patchUsage?: (usage: Usage, v: V) => Usage;
  error: string;
  createdId?: (v: V, r: R) => [string, string] | null;
  touchesTickets?: boolean;
}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: opts.mutationFn,
    onMutate: async (v: V) => {
      await qc.cancelQueries({ queryKey: qk.bootstrap });
      const prev = qc.getQueryData<Workspace>(qk.bootstrap);
      const prevUsage = qc.getQueryData<GetTagUsageOutputType>(settingsKeys.tagUsage);
      if (prev) qc.setQueryData<Workspace>(qk.bootstrap, opts.patch(prev, v));
      if (prevUsage && opts.patchUsage) qc.setQueryData<GetTagUsageOutputType>(settingsKeys.tagUsage, { usage: opts.patchUsage(prevUsage.usage, v) });
      return { prev, prevUsage };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.bootstrap, ctx.prev);
      if (ctx?.prevUsage) qc.setQueryData(settingsKeys.tagUsage, ctx.prevUsage);
      toast.error(errorMessage(e, opts.error));
    },
    onSuccess: (r, v) => {
      const pair = opts.createdId?.(v, r);
      if (pair) swapId(qc, pair[0], pair[1]);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.bootstrap });
      if (opts.patchUsage) qc.invalidateQueries({ queryKey: settingsKeys.tagUsage });
      if (opts.touchesTickets) qc.invalidateQueries({ queryKey: qk.ticketsAll });
    },
  });
}

const byName = <T extends { name: string }>(list: T[]) => [...list].sort((a, b) => a.name.localeCompare(b.name));

/* ---------------------------------------------------------------- general */

export function useSaveSettings() {
  return useWorkspaceWrite({
    mutationFn: (v: SaveSettingsInputType) => saveSettings({ data: v ?? {} }),
    patch: (ws, v) => ({ ...ws, settings: { ...ws.settings, ...v } }),
    error: 'Couldn’t save settings',
  });
}

/* ----------------------------------------------------------------- agents */

type AgentWrite = SaveAgentInputType & { tmpId?: string };

export function useSaveAgent() {
  return useWorkspaceWrite({
    mutationFn: ({ tmpId: _t, ...v }: AgentWrite) => saveAgent({ data: v ?? {} }),
    patch: (ws, v) => {
      if (!v.id) {
        const agent = { id: v.tmpId ?? tmpId(), name: v.name ?? '', email: v.email ?? '', role: v.role ?? 'Agent', teamId: v.teamId ?? null, active: true, signature: '' };
        return { ...ws, agents: byName([...ws.agents, agent]) };
      }
      const change = (a: Workspace['me']) => ({
        ...a,
        ...(v.name !== undefined && { name: v.name }),
        ...(v.email !== undefined && { email: v.email }),
        ...(v.role !== undefined && { role: v.role }),
        ...(v.teamId !== undefined && { teamId: v.teamId }),
        ...(v.active !== undefined && { active: v.active }),
      });
      return { ...ws, me: ws.me.id === v.id ? change(ws.me) : ws.me, agents: ws.agents.map(a => (a.id === v.id ? change(a) : a)) };
    },
    createdId: (v, r) => (v.tmpId && !v.id ? [v.tmpId, r.agent.id] : null),
    error: 'Couldn’t save that team member',
  });
}

export function useSaveMySignature() {
  return useWorkspaceWrite({
    mutationFn: (v: { signature: string }) => saveMySignature({ data: v ?? {} }),
    patch: (ws, v) => ({
      ...ws,
      me: { ...ws.me, signature: v.signature },
      agents: ws.agents.map(a => (a.id === ws.me.id ? { ...a, signature: v.signature } : a)),
    }),
    error: 'Couldn’t save your signature',
  });
}

/* ------------------------------------------------------------------ teams */

type TeamWrite = SaveTeamInputType & { tmpId?: string };

export function useSaveTeam() {
  return useWorkspaceWrite({
    mutationFn: ({ tmpId: _t, ...v }: TeamWrite) => saveTeam({ data: v ?? {} }),
    patch: (ws, v) =>
      v.id
        ? { ...ws, teams: byName(ws.teams.map(t => (t.id === v.id ? { ...t, name: v.name, description: v.description ?? t.description } : t))) }
        : { ...ws, teams: byName([...ws.teams, { id: v.tmpId ?? tmpId(), name: v.name, description: v.description ?? '' }]) },
    createdId: (v, r) => (v.tmpId && !v.id ? [v.tmpId, r.team.id] : null),
    error: 'Couldn’t save the team',
  });
}

export function useDeleteTeam() {
  return useWorkspaceWrite({
    mutationFn: (v: { id: string }) => deleteTeam({ data: v ?? {} }),
    patch: (ws, v) => ({
      ...ws,
      teams: ws.teams.filter(t => t.id !== v.id),
      agents: ws.agents.map(a => (a.teamId === v.id ? { ...a, teamId: null } : a)),
      me: ws.me.teamId === v.id ? { ...ws.me, teamId: null } : ws.me,
    }),
    error: 'Couldn’t delete the team',
  });
}

/* ------------------------------------------------------------------- tags */

type TagWrite = SaveTagInputType & { tmpId?: string; previousName?: string };

const renameIn = (list: string[], from: string, to: string | null) => [...new Set(to ? list.map(t => (t === from ? to : t)) : list.filter(t => t !== from))];

export function useSaveTag() {
  return useWorkspaceWrite({
    mutationFn: ({ tmpId: _t, previousName: _p, ...v }: TagWrite) => saveTag({ data: v ?? {} }),
    patch: (ws, v) => {
      const name = v.name.trim().toLowerCase();
      if (!v.id) return { ...ws, tags: byName([...ws.tags, { id: v.tmpId ?? tmpId(), name, color: v.color ?? '' }]) };
      const from = v.previousName;
      return {
        ...ws,
        tags: byName(ws.tags.map(t => (t.id === v.id ? { ...t, name, color: v.color ?? t.color } : t))),
        macros: from && from !== name ? ws.macros.map(m => ({ ...m, addTags: renameIn(m.addTags, from, name) })) : ws.macros,
      };
    },
    patchUsage: (usage, v) => {
      const from = v.previousName;
      const to = v.name.trim().toLowerCase();
      if (!from || from === to || usage[from] === undefined) return usage;
      const { [from]: n, ...rest } = usage;
      return { ...rest, [to]: (rest[to] ?? 0) + n };
    },
    createdId: (v, r) => (v.tmpId && !v.id ? [v.tmpId, r.tag.id] : null),
    touchesTickets: true,
    error: 'Couldn’t save the tag',
  });
}

export function useDeleteTag() {
  return useWorkspaceWrite({
    mutationFn: ({ id }: { id: string; name: string }) => deleteTag({ data: { id } }),
    patch: (ws, v) => ({
      ...ws,
      tags: ws.tags.filter(t => t.id !== v.id),
      macros: ws.macros.map(m => ({ ...m, addTags: renameIn(m.addTags, v.name, null) })),
    }),
    patchUsage: (usage, v) => {
      const { [v.name]: _gone, ...rest } = usage;
      return rest;
    },
    touchesTickets: true,
    error: 'Couldn’t delete the tag',
  });
}

/* ----------------------------------------------------------------- macros */

type MacroWrite = SaveMacroInputType & { tmpId?: string };

export function useSaveMacro() {
  return useWorkspaceWrite({
    mutationFn: ({ tmpId: _t, ...v }: MacroWrite) => saveMacro({ data: v ?? {} }),
    patch: (ws, v) => {
      const fields = { title: v.title, body: v.body, setStatus: v.setStatus, setPriority: v.setPriority, addTags: v.addTags };
      const known = new Set(ws.tags.map(t => t.name));
      const freshTags = v.addTags.filter(t => !known.has(t)).map(name => ({ id: tmpId(), name, color: '' }));
      const tags = freshTags.length ? byName([...ws.tags, ...freshTags]) : ws.tags;
      if (v.id) return { ...ws, tags, macros: ws.macros.map(m => (m.id === v.id ? { ...m, ...fields } : m)) };
      return { ...ws, tags, macros: [...ws.macros, { id: v.tmpId ?? tmpId(), uses: 0, ...fields }] };
    },
    createdId: (v, r) => (v.tmpId && !v.id ? [v.tmpId, r.id] : null),
    error: 'Couldn’t save the macro',
  });
}

export function useDeleteMacro() {
  return useWorkspaceWrite({
    mutationFn: (v: { id: string }) => deleteMacro({ data: v ?? {} }),
    patch: (ws, v) => ({ ...ws, macros: ws.macros.filter(m => m.id !== v.id) }),
    error: 'Couldn’t delete the macro',
  });
}

/* -------------------------------------------------------------------- sla */

export function useSaveSlaPolicy() {
  return useWorkspaceWrite({
    mutationFn: (v: SaveSlaPolicyInputType) => saveSlaPolicy({ data: v ?? {} }),
    patch: (ws, v) => {
      const { priority, ...fields } = v;
      const exists = ws.slaPolicies.some(p => p.priority === priority);
      const slaPolicies = exists
        ? ws.slaPolicies.map(p => (p.priority === priority ? { ...p, ...fields } : p))
        : [
            ...ws.slaPolicies,
            { id: tmpId(), name: `${priority} priority`, priority, firstResponseMinutes: fields.firstResponseMinutes ?? 240, resolutionMinutes: fields.resolutionMinutes ?? 2880, active: fields.active ?? true },
          ];
      return { ...ws, slaPolicies };
    },
    error: 'Couldn’t save the SLA policy',
  });
}

/* ------------------------------------------------------------------ views */

type ViewWrite = SaveViewInputType & { tmpId?: string };

export function useSaveView() {
  return useWorkspaceWrite({
    mutationFn: ({ tmpId: _t, ...v }: ViewWrite) => saveView({ data: v ?? {} }),
    patch: (ws, v) => {
      const fields = {
        ...(v.name !== undefined && { name: v.name }),
        ...(v.filters !== undefined && { filters: JSON.stringify(v.filters) }),
        ...(v.shared !== undefined && { shared: v.shared }),
      };
      if (v.id) return { ...ws, views: ws.views.map(x => (x.id === v.id ? { ...x, ...fields } : x)) };
      const position = Math.max(0, ...ws.views.map(x => x.position)) + 1;
      return {
        ...ws,
        views: [...ws.views, { id: v.tmpId ?? tmpId(), name: v.name ?? '', filters: JSON.stringify(v.filters ?? {}), ownerId: ws.me.id, shared: v.shared ?? false, position }],
      };
    },
    createdId: (v, r) => (v.tmpId && !v.id ? [v.tmpId, r.id] : null),
    error: 'Couldn’t save the view',
  });
}

export function useDeleteView() {
  return useWorkspaceWrite({
    mutationFn: (v: { id: string }) => deleteView({ data: v ?? {} }),
    patch: (ws, v) => ({ ...ws, views: ws.views.filter(x => x.id !== v.id) }),
    error: 'Couldn’t delete the view',
  });
}

export function useReorderViews() {
  return useWorkspaceWrite({
    mutationFn: (v: { ids: string[] }) => reorderViews({ data: v ?? {} }),
    patch: (ws, v) => {
      const rank = new Map(v.ids.map((id, i) => [id, i + 1]));
      return { ...ws, views: ws.views.map(x => ({ ...x, position: rank.get(x.id) ?? x.position })).sort((a, b) => a.position - b.position) };
    },
    error: 'Couldn’t reorder views',
  });
}
