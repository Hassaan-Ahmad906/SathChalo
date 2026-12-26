import type { SupabaseClient } from '@supabase/supabase-js';
import { readPublicSupabaseConfig } from '@/lib/supabase/config';
import { reportCategories, type Category } from '@/features/feedback/feedbackRepository';
export type Campus = { id: string; universityId: string; name: string; universityName: string };
export type Coverage = Campus & { reviewers: number; coordinators: number; students: number; drivers: number; coordinatorQueue: number; adminQueue: number; canReview: boolean; canManageStaff: boolean };
export type Dashboard = { activeRides: number; completedRides: number; cancelledRides: number; studentQueue: number; driverQueue: number; demand: { area: string; period: string; requests: number }[] };
export type CaseSummary = { id: string; category: Category; createdAt: string };
export type ReportCase = CaseSummary & { details: string; status: 'open' | 'resolved' | 'dismissed'; reporter: string; counterpart: string; decision: string | null; messages: { role: string; body: string; createdAt: string }[] };
export type Appeal = { id: string; action: 'warn' | 'suspend'; reason: string; details: string; createdAt: string };
export type Assignment = { id: string; userId: string; role: 'university_admin' | 'coordinator' | 'system_admin'; campusId: string | null; active: boolean; expiresAt: string | null };
export type Audit = { id: string; actorId: string | null; action: string; targetType: string; targetId: string | null; reason: string | null; createdAt: string };
export type SystemView = { assignments: Assignment[]; audit: Audit[] };
export type ReviewerContact = { assignmentId: string; campusName: string; universityName: string; name: string; email: string; phone: string; location: string; hours: string; published: boolean };
type Inputs = {
  coverage: Record<string, never>;
  campuses: { role: 'university_admin' | 'coordinator' | 'system_admin' }; dashboard: { campusId: string }; reports: { campusId: string }; report: { reportId: string };
  reviewReport: { reportId: string; operationId: string; decision: 'warn' | 'suspend' | 'dismiss'; reason: string }; appeals: { campusId: string };
  reviewAppeal: { appealId: string; operationId: string; accept: boolean; reason: string }; system: Record<string, never>;
  assign: { operationId: string; userId: string; role: 'university_admin' | 'coordinator'; campusId: string; active: boolean; expiresAt: string; reason: string };
  resolve: { operationId: string; kind: 'report' | 'appeal' | 'staff' };
  support: Record<string, never>;
  setSupport: Omit<ReviewerContact, 'campusName' | 'universityName'>;
};
type Results = { coverage: Coverage[]; campuses: Campus[]; dashboard: Dashboard; reports: CaseSummary[]; report: ReportCase; reviewReport: { reportId: string; status: string };
  appeals: Appeal[]; reviewAppeal: { id: string; status: string }; system: SystemView; assign: { id: string; active: boolean };
  support: ReviewerContact[]; setSupport: { saved: true };
  resolve: { found: false } | { found: true; operationId: string; kind: 'report' | 'appeal' | 'staff'; id: string; status: string | null; active: boolean | null } };
export type StaffWrite = { [K in 'reviewReport' | 'reviewAppeal' | 'assign']: { operation: K; args: Inputs[K] } }['reviewReport' | 'reviewAppeal' | 'assign'];
export class WorkspaceError extends Error { constructor(message = 'Workspace could not be loaded. Try again.', public uncertain = false, public access = false) { super(message); } }
const obj = (v: unknown): Record<string, unknown> => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new WorkspaceError(); return v as Record<string, unknown>; };
const txt = (v: unknown, max = 1000): string => { if (typeof v !== 'string' || v.length > max) throw new WorkspaceError(); return v; };
const uid = (v: unknown): string => { const s = txt(v, 36); if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s)) throw new WorkspaceError(); return s; };
const date = (v: unknown): string => { const s = txt(v, 40); if (!Number.isFinite(Date.parse(s))) throw new WorkspaceError(); return s; };
const bool = (v: unknown): boolean => { if (typeof v !== 'boolean') throw new WorkspaceError(); return v; };
const num = (v: unknown): number => { if (!Number.isSafeInteger(v) || (v as number) < 0 || (v as number) > 5000) throw new WorkspaceError(); return v as number; };
const choice = <T extends string>(v: unknown, options: readonly T[]): T => { if (!options.includes(v as T)) throw new WorkspaceError(); return v as T; };
const nullable = <T,>(v: unknown, parse: (v: unknown) => T) => v === null ? null : parse(v);
const list = <T,>(v: unknown, max: number, parse: (v: Record<string, unknown>) => T): T[] => { if (!Array.isArray(v) || v.length > max) throw new WorkspaceError(); return v.map(x => parse(obj(x))); };
const summary = (x: Record<string, unknown>): CaseSummary => ({ id: uid(x.id), category: choice(x.category, Object.keys(reportCategories) as Category[]), createdAt: date(x.createdAt) });
function parse(operation: keyof Inputs, value: unknown): unknown {
  if (operation === 'coverage') return list(value, 1000, x => ({ id: uid(x.id), universityId: uid(x.universityId), name: txt(x.name, 180), universityName: txt(x.universityName, 180), reviewers: num(x.reviewers), coordinators: num(x.coordinators), students: num(x.students), drivers: num(x.drivers), coordinatorQueue: num(x.coordinatorQueue), adminQueue: num(x.adminQueue), canReview: bool(x.canReview), canManageStaff: bool(x.canManageStaff) }));
  if (operation === 'support') return list(value, 120, x => ({ assignmentId: uid(x.assignmentId), campusName: txt(x.campusName, 180), universityName: txt(x.universityName, 180), name: txt(x.name, 120), email: txt(x.email, 254), phone: txt(x.phone, 24), location: txt(x.location, 180), hours: txt(x.hours, 120), published: bool(x.published) }));
  if (operation === 'setSupport') { if (obj(value).saved !== true) throw new WorkspaceError(); return { saved: true }; }
  if (operation === 'campuses') return list(value, 1000, x => ({ id: uid(x.id), universityId: uid(x.universityId), name: txt(x.name, 180), universityName: txt(x.universityName, 180) }));
  if (operation === 'reports') return list(value, 50, summary);
  if (operation === 'appeals') return list(value, 200, x => ({ id: uid(x.id), action: choice(x.action, ['warn', 'suspend']), reason: txt(x.reason), details: txt(x.details), createdAt: date(x.createdAt) }));
  const r = obj(value);
  if (operation === 'dashboard') return { activeRides: num(r.activeRides), completedRides: num(r.completedRides), cancelledRides: num(r.cancelledRides), studentQueue: num(r.studentQueue), driverQueue: num(r.driverQueue),
    demand: list(r.demand, 100, x => ({ area: txt(x.area, 100), period: choice(x.period, ['Morning', 'Afternoon', 'Evening', 'Night']), requests: num(x.requests) })) };
  if (operation === 'report') return { ...summary(r), details: txt(r.details), status: choice(r.status, ['open', 'resolved', 'dismissed']), reporter: txt(r.reporter, 120), counterpart: txt(r.counterpart, 120), decision: nullable(r.decision, txt),
    messages: list(r.messages, 30, x => ({ role: choice(x.role, ['Reporter', 'Counterpart']), body: txt(x.body, 2000), createdAt: date(x.createdAt) })) };
  if (operation === 'system') return { assignments: list(r.assignments, 120, x => ({ id: uid(x.id), userId: uid(x.userId), role: choice(x.role, ['university_admin', 'coordinator', 'system_admin']), campusId: nullable(x.campusId, uid), active: bool(x.active), expiresAt: nullable(x.expiresAt, date) })),
    audit: list(r.audit, 100, x => ({ id: uid(x.id), actorId: nullable(x.actorId, uid), action: txt(x.action, 100), targetType: txt(x.targetType, 80), targetId: nullable(x.targetId, uid), reason: nullable(x.reason, v => txt(v, 2000)), createdAt: date(x.createdAt) })) };
  if (operation === 'reviewReport') return { reportId: uid(r.reportId), status: choice(r.status, ['resolved', 'dismissed']) };
  if (operation === 'reviewAppeal') return { id: uid(r.id), status: choice(r.status, ['accepted', 'denied']) };
  if (operation === 'assign') return { id: uid(r.id), active: bool(r.active) };
  if (r.found === false) return { found: false };
  if (r.found !== true) throw new WorkspaceError();
  return { found: true, operationId: uid(r.operationId), kind: choice(r.kind, ['report', 'appeal', 'staff']), id: uid(r.id), status: nullable(r.status, v => choice(v, ['resolved', 'dismissed', 'accepted', 'denied'])), active: nullable(r.active, bool) };
}
export async function workspace<K extends keyof Inputs>(client: SupabaseClient, who: string, operation: K, args: Inputs[K], signal: AbortSignal): Promise<{ data: Results[K]; expiresAt: number }> {
  const started = Date.now(), write = ['reviewReport', 'reviewAppeal', 'assign', 'setSupport'].includes(operation);
  const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY), session = await client.auth.getSession();
  if (!config || signal.aborted || session.error || session.data.session?.user.id !== who) throw new WorkspaceError('Sign in again to continue.', false, true);
  let response: Response;
  try { response = await fetch(config.url + '/functions/v1/staff-workflows', { method: 'POST', signal,
    headers: { apikey: config.publishableKey, Authorization: 'Bearer ' + session.data.session.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ operation, ...args }) }); }
  catch { throw new WorkspaceError(write ? 'The action could not be confirmed. Check its status.' : 'Check your connection and try again.', write); }
  if (!response.ok) throw new WorkspaceError([401, 403].includes(response.status) ? 'Confirm your staff access to continue.' : response.status === 409 ? 'This record changed. Refresh before continuing.' : response.status === 400 ? 'Check the decision, expiry and reason.' : 'Workspace is temporarily unavailable.', write && response.status >= 500, [401, 403].includes(response.status));
  try {
    const r = obj(await response.json()), issued = Date.parse(txt(r.expiresAt, 40)), server = Date.parse(response.headers.get('date') ?? ''), now = Date.now();
    const remaining = issued - (Number.isFinite(server) ? server : now);
    if (!Number.isFinite(issued) || remaining <= 0 || remaining > 61000) throw new WorkspaceError();
    // Case text gets a conservative one-minute display lease. Identity/document
    // review retains its separate, unchanged thirty-second cap.
    const expiresAt = Math.min(started + 60000, now + remaining - (Number.isFinite(server) ? 1000 : 0));
    if (expiresAt <= now) throw new WorkspaceError();
    const data = parse(operation, r.result) as Results[K];
    const input = args as Record<string, unknown>, output = data as Record<string, unknown>;
    if ((operation === 'report' && output.id !== input.reportId) || (operation === 'reviewReport' && output.reportId !== input.reportId) || (operation === 'reviewAppeal' && output.id !== input.appealId)
      || (operation === 'resolve' && output.found === true && (output.operationId !== input.operationId || output.kind !== input.kind))) throw new WorkspaceError();
    return { data, expiresAt };
  } catch { throw new WorkspaceError(write ? 'The action could not be confirmed. Check its status.' : 'Workspace could not be loaded. Try again.', write); }
}
