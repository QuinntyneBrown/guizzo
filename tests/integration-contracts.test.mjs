// Holds docs/integration-contracts.md to the Tutti client contract it records.
// The route list, field sets and enums below are transcribed from
// docs/client-api/openapi.yaml and ClientRoutes.cs at TUTTI_REVISION.
// They check the document only; no request is ever sent.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'docs', 'integration-contracts.md');
const doc = existsSync(file) ? readFileSync(file, 'utf8').replace(/\r\n?/g, '\n') : '';

const TUTTI_REVISION = '57b739cd0944b6265bd6fdd116785abbe56f1b3f';

const ROUTES = [
  'GET /api/client',
  'POST /api/jobs',
  'GET /api/jobs',
  'GET /api/jobs/{id}',
  'GET /api/jobs/{id}/events',
  'GET /api/jobs/{id}/output',
  'GET /api/jobs/{id}/artifacts',
  'GET /api/jobs/{id}/artifacts/{artifactId}',
  'POST /api/jobs/{id}/cancel',
  'GET /api/client/workflows',
  'POST /api/client/workflows/{id}/runs',
  'GET /api/client/runs/{id}',
  'GET /api/client/runs/{id}/events',
];

const JOB_STATUS = ['Blocked', 'Queued', 'Running', 'Succeeded', 'Failed', 'Cancelled'];
const WAITING = ['no-computer-accepting', 'kind-not-accepted', 'missing-capabilities', 'no-agent',
  'all-busy', 'agent-limit', 'agent-signed-out', 'run-limit'];
const PROBLEM_CODES = ['repository-url-scheme', 'output-schema-external-ref', 'output-schema-invalid',
  'callback-url-not-local', 'idempotency-key-invalid', 'idempotency-key-reused', 'unknown-dependency',
  'dependency-cycle', 'workflow-parameters-invalid'];
const AGENT_RUN = ['agent', 'structured', 'session', 'activeAt', 'doing', 'turns', 'inputTokens',
  'outputTokens', 'costUsd'];

// name -> [required fields, optional fields]
const SHAPES = {
  client: [['id', 'name'], []],
  'job-draft': [['kind', 'title', 'prompt'], ['repository', 'requiredCapabilities', 'priority',
    'dependsOn', 'dedupKey', 'maxAttempts', 'localOnly', 'pushBranch', 'timeLimitSeconds', 'output',
    'callback']],
  'submit-answer': [['jobId', 'status', 'deduplicated'], ['waiting']],
  job: [['jobId', 'draft', 'status', 'createdBy', 'attemptCount', 'cancelRequested',
    'createdTimestamp', 'updatedTimestamp', 'createdAt'], ['client', 'node', 'nodeName', 'run',
    'result', 'waiting', 'idempotencyKey', 'receivedAt', 'startedAt', 'completedAt',
    'lastHeartbeatAt', 'notBefore', 'lastAttempt', 'reason']],
  'cancel-answer': [['jobId', 'status', 'cancelRequested'], []],
  problem: [['title', 'status'], ['type', 'detail', 'code', 'errors']],
  'run-request': [[], ['parameters', 'callback']],
  'run-answer': [['runId', 'workflowId', 'status', 'deduplicated'], []],
  run: [['id', 'workflowId', 'title', 'status', 'finished', 'createdAt', 'steps'], ['callback']],
};

// ```json contract:<shape>
function examples() {
  return [...doc.matchAll(/^```json contract:([a-z-]+)\n([\s\S]*?)^```$/gm)]
    .map(([, shape, body]) => ({ shape, value: JSON.parse(body) }));
}

const of = (shape) => examples().filter((e) => e.shape === shape).map((e) => e.value);

function section(heading) {
  const start = doc.indexOf(`\n## ${heading}\n`);
  if (start < 0) return '';
  const end = doc.indexOf('\n## ', start + 4);
  return doc.slice(start, end < 0 ? undefined : end);
}

describe('integration contracts', () => {
  test('records the Tutti revision and the deployed version it was compared with', () => {
    assert.ok(doc.includes(TUTTI_REVISION), 'source revision');
    assert.ok(doc.includes('0.1.245'), 'deployed version');
  });

  test('covers each required subject', () => {
    for (const heading of ['Sources and verification', 'Allowed routes', 'Permission boundary',
      'Jobs', 'Idempotency and recovery', 'Workflows and runs', 'Events', 'Errors', 'Cancellation',
      'What each provider exposes', 'Capacity data: manual, stale and unknown',
      'Provider eligibility', 'On-device model', 'Contract tests', 'Gaps']) {
      assert.ok(section(heading).length > heading.length + 40, `section "${heading}"`);
    }
  });

  test('lists exactly the routes a client token reaches', () => {
    const listed = [...section('Allowed routes').matchAll(/^\| `((?:GET|POST) \/[^`]+)` \|/gm)]
      .map((m) => m[1]);
    assert.deepEqual([...listed].sort(), [...ROUTES].sort());
  });

  test('has a row for each provider', () => {
    for (const agent of ['claude', 'codex', 'agy', 'copilot']) {
      assert.match(section('What each provider exposes'), new RegExp(`^\\| \`${agent}\` \\|`, 'm'));
    }
  });

  test('gives an example of every shape, using only known fields', () => {
    const found = examples();
    for (const shape of Object.keys(SHAPES)) {
      assert.ok(found.some((e) => e.shape === shape), `example of ${shape}`);
    }
    for (const { shape, value } of found) {
      assert.ok(SHAPES[shape], `unknown shape ${shape}`);
      const [required, optional] = SHAPES[shape];
      for (const key of required) assert.ok(key in value, `${shape} needs ${key}`);
      for (const key of Object.keys(value)) {
        assert.ok([...required, ...optional].includes(key), `${shape} has no field ${key}`);
      }
    }
  });

  test('uses only real statuses, waiting reasons, problem codes and usage fields', () => {
    for (const value of [...of('submit-answer'), ...of('job'), ...of('cancel-answer')]) {
      assert.ok(JOB_STATUS.includes(value.status), value.status);
      if (value.waiting) assert.ok(WAITING.includes(value.waiting.reason), value.waiting.reason);
    }
    for (const value of of('problem')) {
      if (value.code) assert.ok(PROBLEM_CODES.includes(value.code), value.code);
    }
    for (const { run } of of('job')) {
      for (const key of Object.keys(run ?? {})) assert.ok(AGENT_RUN.includes(key), `run.${key}`);
    }
  });

  test('pins one agent, one attempt and this computer in every job draft', () => {
    for (const draft of [...of('job-draft'), ...of('job').map((job) => job.draft)]) {
      const agents = draft.requiredCapabilities.filter((c) => c.startsWith('agent:'));
      assert.equal(agents.length, 1);
      assert.equal(draft.maxAttempts, 1);
      assert.equal(draft.localOnly, true);
    }
  });

  test('never reports a missing usage figure as zero', () => {
    const runs = of('job').map((job) => job.run).filter((run) => run && !run.structured);
    assert.ok(runs.length > 0, 'an example of a run without usage');
    for (const run of runs) {
      for (const key of ['turns', 'inputTokens', 'outputTokens', 'costUsd']) {
        assert.ok(!(key in run), `${run.agent} must omit ${key}`);
      }
    }
  });

  test('holds no text shaped like a client token', () => {
    assert.doesNotMatch(doc, /tutti_[A-Za-z0-9_-]{43}/);
  });
});
