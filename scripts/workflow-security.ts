import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const appRequire = createRequire(join(import.meta.dirname, '../apps/studio/package.json'));
const { load } = createRequire(appRequire.resolve('electron-builder'))('js-yaml') as { load(source: string): unknown };
const allowedEvents = new Set(['pull_request', 'push', 'workflow_dispatch']);
const hostedRunners = new Set(['ubuntu-24.04', 'windows-latest']);
const readJobPermissions = '{"contents":"read"}';
const openPrJobPermissions = '{"contents":"write","pull-requests":"write"}';

/** Manual ops workflows that may open PRs or call secret-backed CLIs. Not PR-triggered. */
export const privilegedDispatchWorkflows = new Set(['openwiki-update.yml']);

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function referencesSecrets(value: unknown): boolean {
  if (typeof value === 'string') return value.includes('${{') && /\bsecrets\b/i.test(value);
  if (Array.isArray(value)) return value.some(referencesSecrets);
  return record(value) && Object.values(value).some(referencesSecrets);
}

function shellExpression(defaults: unknown): boolean {
  return record(defaults) && record(defaults.run) && typeof defaults.run.shell === 'string' && defaults.run.shell.includes('${{');
}

function triggerEvents(workflow: Record<string, unknown>): string[] {
  const trigger = workflow.on;
  if (typeof trigger === 'string') return [trigger];
  if (Array.isArray(trigger)) return trigger.filter((event): event is string => typeof event === 'string');
  if (record(trigger)) return Object.keys(trigger);
  return [];
}

function loadWorkflow(source: string): { failures: string[]; workflow?: Record<string, unknown> } {
  let workflow: unknown;
  try {
    workflow = load(source);
  } catch {
    return { failures: ['Workflow must be valid YAML'] };
  }
  if (!record(workflow)) return { failures: ['Workflow must be a mapping'] };
  try {
    JSON.stringify(workflow);
  } catch {
    return { failures: ['Workflow must be an acyclic YAML mapping'] };
  }
  return { failures: [], workflow };
}

function auditSteps(steps: unknown[], fail: (message: string) => void): void {
  for (const [index, step] of steps.entries()) {
    if (!record(step)) {
      fail(`Step ${index + 1} must be a mapping`);
      continue;
    }
    if (Object.hasOwn(step, 'run') === Object.hasOwn(step, 'uses')) {
      fail(`Step ${index + 1} must define exactly one of run or uses`);
    }
    if ('run' in step && (typeof step.run !== 'string' || step.run.includes('${{'))) {
      fail(`Step ${index + 1} must use environment variables instead of shell expressions`);
    }
    if (typeof step.shell === 'string' && step.shell.includes('${{')) fail('Step shells must not interpolate expressions');
    if ('uses' in step) {
      if (typeof step.uses !== 'string' || !/^[\w-]+\/[\w.-]+(?:\/[\w.-]+)*@[a-f0-9]{40}$/.test(step.uses)) {
        fail(`Step ${index + 1} action must be pinned to a full commit SHA`);
        continue;
      }
      const action = step.uses.split('@')[0]!.toLowerCase();
      const segments = action.split('/');
      if (segments.some((segment) => segment === '.' || segment === '..')) fail('Action paths must not contain dot segments');
      const repository = segments.slice(0, 2).join('/');
      const inputs = record(step.with) ? step.with : {};
      if (repository === 'actions/checkout' && inputs['persist-credentials'] !== false) fail('Checkout must not persist credentials');
      if (/cache/.test(action) || 'cache' in inputs || 'cache-dependency-path' in inputs) fail('Cross-run caches are not allowed');
      if (action.startsWith('anthropics/claude-')) fail('Secret-backed agent actions are not allowed');
      if (typeof inputs.script === 'string' && inputs.script.includes('${{')) fail('Action scripts must not interpolate expressions');
    }
  }
}

export function workflowFiles(directory: string): string[] {
  return readdirSync(directory).filter((file) => /\.ya?ml$/.test(file)).sort();
}

export function auditWorkflow(source: string): string[] {
  const loaded = loadWorkflow(source);
  if (!loaded.workflow) return loaded.failures;
  const failures = [...loaded.failures];
  const workflow = loaded.workflow;

  if (referencesSecrets(workflow)) failures.push('Workflow must not reference secrets');
  if (shellExpression(workflow.defaults)) failures.push('Workflow shell defaults must not interpolate expressions');
  if (!record(workflow.permissions) || Object.keys(workflow.permissions).length !== 0) {
    failures.push('Workflow permissions must be empty');
  }
  const events = triggerEvents(workflow);
  if (events.length === 0 || events.some((event) => !allowedEvents.has(event))) {
    failures.push('Only pull_request, push and workflow_dispatch triggers are allowed');
  }
  if (!record(workflow.jobs) || Object.keys(workflow.jobs).length === 0) return [...failures, 'Workflow must define jobs'];

  for (const [id, job] of Object.entries(workflow.jobs)) {
    const fail = (message: string): void => { failures.push(`${id}: ${message}`); };
    if (!record(job)) {
      fail('Job must be a mapping');
      continue;
    }
    if (!record(job.permissions) || JSON.stringify(job.permissions) !== readJobPermissions) {
      fail('Job permissions must be contents: read only');
    }
    if (typeof job['runs-on'] !== 'string' || !hostedRunners.has(job['runs-on'])) fail('Job must use an approved GitHub-hosted runner');
    if (shellExpression(job.defaults)) fail('Job shell defaults must not interpolate expressions');
    for (const field of ['uses', 'secrets', 'environment', 'container', 'services']) {
      if (field in job) fail(`Job must not define ${field}`);
    }
    if (!Array.isArray(job.steps) || job.steps.length === 0) {
      fail('Job must define steps');
      continue;
    }
    auditSteps(job.steps, fail);
  }
  return failures;
}

/** Stricter-than-nothing rules for secret-backed, dispatch-only ops workflows. */
export function auditPrivilegedDispatchWorkflow(source: string): string[] {
  const loaded = loadWorkflow(source);
  if (!loaded.workflow) return loaded.failures;
  const failures = [...loaded.failures];
  const workflow = loaded.workflow;

  if (shellExpression(workflow.defaults)) failures.push('Workflow shell defaults must not interpolate expressions');
  if (!record(workflow.permissions) || Object.keys(workflow.permissions).length !== 0) {
    failures.push('Workflow permissions must be empty');
  }
  const events = triggerEvents(workflow);
  if (events.length !== 1 || events[0] !== 'workflow_dispatch') {
    failures.push('Privileged workflows may only use workflow_dispatch');
  }
  if (!record(workflow.jobs) || Object.keys(workflow.jobs).length === 0) return [...failures, 'Workflow must define jobs'];

  for (const [id, job] of Object.entries(workflow.jobs)) {
    const fail = (message: string): void => { failures.push(`${id}: ${message}`); };
    if (!record(job)) {
      fail('Job must be a mapping');
      continue;
    }
    const permissions = record(job.permissions) ? JSON.stringify(job.permissions) : '';
    if (permissions !== readJobPermissions && permissions !== openPrJobPermissions) {
      fail('Job permissions must be contents: read, or contents: write with pull-requests: write');
    }
    if (typeof job['runs-on'] !== 'string' || !hostedRunners.has(job['runs-on'])) fail('Job must use an approved GitHub-hosted runner');
    if (shellExpression(job.defaults)) fail('Job shell defaults must not interpolate expressions');
    for (const field of ['uses', 'secrets', 'environment', 'container', 'services']) {
      if (field in job) fail(`Job must not define ${field}`);
    }
    if (!Array.isArray(job.steps) || job.steps.length === 0) {
      fail('Job must define steps');
      continue;
    }
    auditSteps(job.steps, fail);
  }
  return failures;
}

export function auditWorkflowDirectory(directory: string): string[] {
  const files = workflowFiles(directory);
  if (files.length === 0) return ['No workflow files found'];
  return files.flatMap((file) => {
    const source = readFileSync(join(directory, file), 'utf8');
    const audit = privilegedDispatchWorkflows.has(file) ? auditPrivilegedDispatchWorkflow : auditWorkflow;
    return audit(source).map((failure) => `${file}: ${failure}`);
  });
}
