export interface CheckIn { id: number; value: number; note: string | null; time: string }
export interface Goal {
  id: string; title: string; priority: number; date: string; metric: string; unit: string; direction: string;
  baseline: number; target: number; status: string; version: number; sample: boolean;
  latest: CheckIn | null; progress: number | null; checkIns: CheckIn[];
}
export interface Container {
  id: string; title: string; goalId: string; milestoneId: string; project: string; repository: string; ref: string;
  version: number; sample: boolean;
}
export interface Estimate { provider: string; amount: number; unit: string }
export interface Item {
  id: string; title: string; prompt: string; kind: string; goalId: string | null; milestoneId: string | null;
  featureId: string | null; contribution: number | null; value: number | null; effort: number | null;
  ready: boolean; approved: boolean; approvedAt: string | null; checks: { text: string; verdict: string | null }[];
  dependencies: string[]; providers: string[]; estimates: Estimate[]; project: string; repository: string;
  ref: string; timeLimitSeconds: number; costLimit: number | null; publish: boolean; horizon: string;
  due: string | null; position: number; pinned: boolean; declined: boolean; deferUntil: string | null;
  closedAt: string | null; version: number; sample: boolean;
}
export interface Account { id: string; provider: string; label: string; confirmed: boolean; sample: boolean }
export interface Balance {
  remaining: number | null; held: number; reserve: number; available: number | null; used: number | null;
  status: 'Current' | 'Estimated' | 'Stale' | 'Unknown'; source: string | null; observedAt: string | null;
  ageHours: number | null; calibrationId: string | null; unconfirmed: boolean;
}
export interface Observation { id: number; amount: number | null; unit: string; source: string; at: string; calibrationId: string | null }
export interface Period { id: number; start: string; end: string; allowance: number | null; reserve: number; used: number | null; source: string; confidence: string }
export interface Window {
  id: string; accountId: string; label: string; unit: string; currency: string | null; allowance: number | null;
  reserve: number; zone: string; renewHours: number; periodStart: string; reset: string | null; version: number;
  sample: boolean; balance: Balance; observations: Observation[]; periods: Period[];
}
export interface Fit { windowId: string; label: string; amount: number; unit: string; available: number; estimated: boolean }
export interface Placement {
  itemId: string; title: string; provider: string | null; accountId: string | null; scheduled: boolean;
  constraint: number | null; reason: string; ownerChoice: boolean; wait: string | null; decidedBy: string | null;
  fits: Fit[]; reset: string | null; open: boolean;
}
export interface Alternative { itemId: string; title: string; lowerBecause: string }
export interface Explanation {
  goal: string; milestone: string; whyNow: string; whyProvider: string; resets: string; usage: string;
  alternatives: Alternative[]; blocked: Alternative[];
  runnerUp: string | null; ladder: { name: string; detail: string; decides: boolean }[];
}
export interface Plan {
  placements: Placement[];
  next: { kind: string; title: string; detail: string; itemId: string | null };
  explanation: Explanation | null;
  slipping: { itemId: string; title: string; due: string; reason: string }[];
  noFit: { failures: Record<string, number>; needsAllowances: boolean } | null;
  forecasts: { windowId: string; planned: number; projectedUnused: number | null }[];
}
export interface Dispatch {
  id: string; itemId: string; accountId: string; provider: string; status: string; label: string; origin: string;
  jobId: string | null; destination: string; body: string; createdAt: string; firstSentAt: string | null;
  retryAt: string | null; finishedAt: string | null; cancelRequested: boolean; settled: boolean;
  agent: string | null; substituted: boolean; substitutionAcknowledged: boolean; summary: string | null;
  waiting: string | null; waitingUntil: string | null; turns: number | null; inputTokens: number | null;
  outputTokens: number | null; costUsd: number | null; output: string[]; artifacts: string[];
  error: string | null; acceptedAt: string | null;
}
export interface Usage {
  id: number; dispatchId: string; windowId: string; periodStart: string; amount: number; unit: string;
  confirmed: boolean; attempt: number; at: string; corrects: number | null; superseded: boolean;
}
export interface Efficiency {
  windowId: string; window: string; provider: string; unit: string; used: number | null; usable: number | null;
  percent: number | null; unused: number | null; estimated: boolean;
}
export interface Alignment {
  aligned: number; total: number; percent: number | null;
  goals: { goalId: string; title: string; points: number; change: string }[];
}
export interface Queue {
  enabled: boolean; providers: string[]; repositories: string[]; maxJobs: number | null; maxAmount: number | null;
  concurrency: number | null; expires: string | null; sent: number; used: Record<string, number>; reason: string | null;
}
export interface Workspace {
  now: string; revision: number; zone: string; sample: boolean;
  goals: Goal[]; milestones: Container[]; features: Container[]; items: Item[];
  history: { id: number; itemId: string; at: string; text: string }[];
  providers: { id: string; name: string; reports: string; entered: string }[];
  accounts: Account[]; windows: Window[];
  calibrations: { id: string; provider: string; fromUnit: string; toUnit: string; factor: number; at: string }[];
  usage: Usage[];
  reservations: { id: number; dispatchId: string; windowId: string; periodStart: string; amount: number; unit: string }[];
  blocks: { provider: string; reason: string; until: string | null }[];
  dispatches: Dispatch[];
  cancelAdvised: string[];
  plan: Plan;
  measures: { week: string; alignment: Alignment; efficiency: Efficiency[] };
  connection: {
    configured: boolean; address: string; authority: string; callbackUrl: string; destination: string;
    tokenSet: boolean; halted: string | null; unreachable: boolean; lastContact: string | null; remedy: string | null;
  };
  settings: {
    providers: string[];
    limits: { concurrency: number; maxTimeSeconds: number; maxCost: number };
    freshHours: number; stopped: boolean; queue: Queue;
    access: { enabled: boolean; passphraseSet: boolean; certificate: string; certificateKey: string; host: string; port: number };
  };
  workflowRuns: { id: string; workflowId: string; title: string; status: string; steps: string; startedAt: string }[];
  plannerError: string | null;
}
