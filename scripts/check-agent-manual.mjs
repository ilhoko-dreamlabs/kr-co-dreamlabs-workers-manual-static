import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://manual.workers.dreamlabs.co.kr';
const manifestFile = 'agent/capabilities.json';
const openapiFile = 'agent/rra/v1/openapi.json';
const exampleFile = 'agent/rra/v1/examples.json';
const guideFile = 'agent/rra/v1/continue-session.md';
const releaseFile = 'agent/releases/index.md';
const errors = [];
let links = 0;

function expect(condition, context, message) {
  if (!condition) errors.push(`${context}: ${message}`);
}

const text = (file) => readFile(path.resolve(root, file), 'utf8');
const agentRelative = (file) => path.posix.relative('agent', file);
const withoutCode = (content) => content.replace(/^`{3,}[^\n]*\n[\s\S]*?^`{3,}\s*$/gm, '');
const markdownLinks = (content) => [...withoutCode(content).matchAll(/\[[^\]\n]+\]\(\s*(?:<([^>\n]+)>|([^\s)]+))(?:\s+["'][^"'\n]*["'])?\s*\)/g)]
  .map(([, wrapped, plain]) => wrapped ?? plain);

function markdownHasAnchor(content, anchor) {
  return [...withoutCode(content).matchAll(/^ {0,3}#{1,6} +(.+?) *#* *$/gm)].some(([, heading]) => {
    const slug = heading.toLowerCase().replace(/[^\p{L}\p{N}_\s-]/gu, '').replace(/\s+/g, '-');
    return slug === anchor;
  });
}

async function checkLink(from, href) {
  links++;
  try {
    const url = new URL(href, `${origin}/${from}`);
    if (url.origin !== origin) return;
    let file = decodeURIComponent(url.pathname).slice(1);
    const target = path.resolve(root, file);
    const relative = path.relative(root, target);
    if (path.isAbsolute(relative) || relative.split(path.sep)[0] === '..') throw new Error('path leaves the site');
    if ((await stat(target)).isDirectory()) file = path.posix.join(file, 'index.html');
    const content = await text(file);
    if (!url.hash) return;
    const anchor = decodeURIComponent(url.hash.slice(1));
    const found = file.endsWith('.md')
      ? markdownHasAnchor(content, anchor)
      : [...content.matchAll(/\bid=["']([^"']+)["']/g)].some(([, id]) => id === anchor);
    expect(found, from, `${href} has no target anchor`);
  } catch (error) {
    errors.push(`${from}: cannot resolve ${href} (${error.message})`);
  }
}

async function markdownFiles(directory) {
  const files = [];
  for (const item of await readdir(path.resolve(root, directory), { withFileTypes: true })) {
    const file = path.posix.join(directory, item.name);
    if (item.isDirectory()) files.push(...await markdownFiles(file));
    else if (file.endsWith('.md')) files.push(file);
  }
  return files;
}

async function json(file) {
  try {
    return JSON.parse(await text(file));
  } catch (error) {
    errors.push(`${file}: ${error.message}`);
    return null;
  }
}

async function requiredText(file) {
  try {
    return await text(file);
  } catch (error) {
    errors.push(`${file}: cannot read required entry (${error.code ?? error.message})`);
    return '';
  }
}

const discoveryLinks = markdownLinks(await requiredText('llms.txt'));
expect(discoveryLinks.includes(`${origin}/agent/index.md`), 'llms.txt', 'link to the agent entry using its public URL');
expect(discoveryLinks.includes(`${origin}/${manifestFile}`), 'llms.txt', 'link to the capability manifest using its public URL');
for (const href of discoveryLinks) await checkLink('llms.txt', href);
for (const file of await markdownFiles('agent')) {
  for (const href of markdownLinks(await text(file))) await checkLink(file, href);
}
const entry = 'agent/index.html';
for (const [, href] of (await requiredText(entry)).matchAll(/\b(?:href|src)=["']([^"']+)["']/g)) await checkLink(entry, href);

const manifest = await json(manifestFile);
expect(manifest?.formatVersion === 1, manifestFile, 'formatVersion must be 1');
expect(/^\d{4}-\d{2}-\d{2}$/.test(manifest?.documentRevision), manifestFile, 'use a YYYY-MM-DD documentRevision');
expect(Array.isArray(manifest?.capabilities), manifestFile, 'capabilities must be an array');
const ids = new Set();
for (const capability of Array.isArray(manifest?.capabilities) ? manifest.capabilities : []) {
  const id = capability?.id;
  const label = `${manifestFile} (${id ?? 'missing id'})`;
  expect(typeof id === 'string' && /^[a-z][a-z0-9-]*(?:\.[a-z0-9-]+)+$/.test(id), label, 'invalid capability id');
  expect(!ids.has(id), label, 'duplicate capability id');
  ids.add(id);
  expect(capability?.authorization && typeof capability.authorization === 'object' && !Array.isArray(capability.authorization),
    label, 'authorization must describe the required access');
  for (const field of ['documentation', 'examples', 'compatibility', 'contract']) {
    const href = capability?.[field];
    if (field === 'contract' && href === undefined) continue;
    if (expectRelativeReference(href, label, field)) await checkLink(manifestFile, href);
  }
  if (id !== 'rra.http.continue-session' && id !== 'rra.worker.continue-session') continue;
  const http = id === 'rra.http.continue-session';
  expect(capability.protocol === 'rra' && capability.protocolVersion === 'v1', label, 'identify the RRA v1 contract');
  expect(capability.transport === (http ? 'http' : 'worker-tool'), label, 'transport does not match the capability id');
  expect(capability.authorization?.perRequestConsoleApproval === !http, label, 'require per-request Console approval for Worker tools only');
  const fragment = http ? 'external-http' : 'worker-to-worker';
  expect(capability.documentation === `${agentRelative(guideFile)}#${fragment}`, label, 'link to the matching continuation procedure');
  expect(capability.examples === agentRelative(exampleFile) && capability.compatibility === agentRelative(releaseFile),
    label, 'link to the RRA v1 examples and release index');
  if (http) {
    expect(capability.contract === agentRelative(openapiFile), label, 'link the HTTP capability to the OpenAPI contract');
    expect(capability.tools === undefined, label, 'Worker tools belong to the worker-tool capability');
  } else {
    const tools = ['rra.targets', 'rra.preview', 'rra.status'];
    expect(Array.isArray(capability.tools) && capability.tools.length === tools.length && tools.every((tool) => capability.tools.includes(tool)),
      label, 'list rra.targets, rra.preview and rra.status as Worker tools');
    expect(capability.contract === undefined, label, 'OpenAPI belongs to the HTTP capability');
  }
}
expect(ids.has('rra.http.continue-session') && ids.has('rra.worker.continue-session'), manifestFile, 'list both RRA v1 continuation capabilities');

function expectRelativeReference(href, label, field) {
  const valid = typeof href === 'string' && /^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:md|json)(?:#[a-z0-9-]+)?$/.test(href);
  expect(valid, label, `${field} must reference a Markdown or JSON file under agent/`);
  return valid;
}

const openapi = await json(openapiFile);
expect(/^3\.\d+\.\d+$/.test(openapi?.openapi), openapiFile, 'missing OpenAPI 3 version');
const operations = [
  ['/api/v1/requests', 'post', ['202']],
  ['/api/v1/requests/{requestId}/result', 'get', ['202', '200']],
  ['/api/v1/sessions/{sessionId}', 'get', ['200']],
];
const operationIds = new Set();
for (const [route, method, statuses] of operations) {
  const label = `${openapiFile} ${method.toUpperCase()} ${route}`;
  const operation = openapi?.paths?.[route]?.[method];
  const id = operation?.operationId;
  expect(typeof id === 'string' && id.length > 0, label, 'missing operationId');
  expect(id === undefined || !operationIds.has(id), label, 'operationId must be unique');
  operationIds.add(id);
  for (const status of statuses) expect(operation?.responses?.[status], label, `declare the ${status} response`);
}

function checkOpenApiRefs(value, context) {
  if (!value || typeof value !== 'object') return;
  if (Object.hasOwn(value, '$ref')) {
    const ref = value.$ref;
    let target;
    try {
      if (typeof ref === 'string' && ref.startsWith('#/')) {
        target = decodeURIComponent(ref.slice(2)).split('/').reduce((node, token) => {
          const key = token.replaceAll('~1', '/').replaceAll('~0', '~');
          return node && Object.hasOwn(node, key) ? node[key] : undefined;
        }, openapi);
      }
    } catch {
      // The diagnostic below includes the unresolved pointer and its location.
    }
    expect(target !== undefined, `${openapiFile} ${context}`, `unresolved local $ref ${ref}`);
  }
  for (const [key, child] of Object.entries(value)) checkOpenApiRefs(child, `${context}/${key}`);
}
checkOpenApiRefs(openapi, '#');

const examples = await json(exampleFile);
expect(examples?.protocol === 'rra' && examples.protocolVersion === 'v1' && examples.synthetic === true,
  exampleFile, 'identify examples as synthetic RRA v1 data');
const { first, followUp, resultPathTemplate, sessionPathTemplate } = examples?.http ?? {};
const firstKey = first?.headers?.['Idempotency-Key'];
const followUpKey = followUp?.headers?.['Idempotency-Key'];
expect(typeof firstKey === 'string' && firstKey.length > 0 && typeof followUpKey === 'string' && followUpKey.length > 0 && firstKey !== followUpKey,
  exampleFile, 'the two distinct requests need distinct Idempotency-Key values');
expect([first?.body, followUp?.body].every((body) => typeof body?.prompt === 'string' && body.prompt.trim() && body.waitSeconds === 0),
  exampleFile, 'both HTTP examples need a prompt and waitSeconds: 0');
expect(first?.body && !Object.hasOwn(first.body, 'sessionId') && followUp?.body?.sessionId === '<sessionId from first completed result>',
  exampleFile, 'omit sessionId in the first request and take it from the first completed result in the follow-up');
expect(resultPathTemplate === operations[1][0] && sessionPathTemplate === operations[2][0],
  exampleFile, 'result and session paths must match the OpenAPI operations');
const { firstPreview, followUpPreview } = examples?.worker ?? {};
expect(typeof firstPreview?.connectorId === 'string' && firstPreview.connectorId && firstPreview.connectorId === followUpPreview?.connectorId &&
  [firstPreview, followUpPreview].every((preview) => typeof preview?.prompt === 'string' && preview.prompt.trim()),
  exampleFile, 'both Worker previews need prompts and the same Connector ID');
expect(firstPreview && !Object.hasOwn(firstPreview, 'sessionAnchorId') && followUpPreview?.sessionAnchorId === '<sessionAnchorId from first preview>',
  exampleFile, 'reuse the first preview sessionAnchorId in the Worker follow-up only');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Validated agent discovery, ${links} links, ${ids.size} capabilities, RRA v1 OpenAPI references and synthetic continuation examples.`);
}
