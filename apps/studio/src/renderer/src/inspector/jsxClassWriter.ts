import { parse } from '@babel/parser';

const SAFE_CLASS_TOKEN_RE = /^[A-Za-z0-9_:./[\]#%()-]{1,128}$/;

export function isValidClassToken(token: string): boolean {
  return SAFE_CLASS_TOKEN_RE.test(token) && !token.includes('&') && !token.includes('$');
}

export function sanitizeClassTokens(tokens: readonly string[]): string[] {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of tokens) {
    const trimmed = raw.trim().replace(/^\./, '');
    if (!isValidClassToken(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    clean.push(trimmed);
  }
  return clean;
}

function encodeJsxDoubleQuotedLiteral(value: string): string {
  const escaped = value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;');
  return `"${escaped}"`;
}

interface AstSpanNode {
  type: string;
  start?: number | null;
  end?: number | null;
  loc?: { start: { line: number; column: number }; end: { line: number; column: number } } | null;
  [key: string]: unknown;
}

function collectJsxOpeningElementsOnLine(
  root: unknown,
  targetLine: number,
  out: AstSpanNode[],
): void {
  if (typeof root !== 'object' || root === null) return;
  if (Array.isArray(root)) {
    for (const item of root) collectJsxOpeningElementsOnLine(item, targetLine, out);
    return;
  }
  const node = root as AstSpanNode;
  if (node.type === 'JSXOpeningElement' && node.loc?.start.line === targetLine) {
    out.push(node);
  }
  for (const [key, val] of Object.entries(node)) {
    if (key === 'loc' || key === 'start' || key === 'end' || key === 'comments' || key === 'tokens') {
      continue;
    }
    if (typeof val === 'object' && val !== null) {
      collectJsxOpeningElementsOnLine(val, targetLine, out);
    }
  }
}

function verifyRewrittenOpeningTagIsSafeStringLiteral(
  rewrittenSource: string,
  targetLine: number,
  targetColumn: number | undefined,
  expectedValue: string,
): boolean {
  try {
    const ast = parse(rewrittenSource, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript'],
    });
    const candidates: AstSpanNode[] = [];
    collectJsxOpeningElementsOnLine(ast.program, targetLine, candidates);
    const chosen = pickCandidateByColumn(candidates, targetColumn);
    if (!chosen) return false;
    const attrs = Array.isArray(chosen['attributes']) ? (chosen['attributes'] as AstSpanNode[]) : [];
    const classAttrs = attrs.filter(
      (attr) =>
        attr.type === 'JSXAttribute' &&
        (attr['name'] as AstSpanNode | undefined)?.type === 'JSXIdentifier' &&
        (attr['name'] as AstSpanNode | undefined)?.['name'] === 'className',
    );
    if (classAttrs.length !== 1) return false;
    const valNode = classAttrs[0]!['value'] as AstSpanNode | null | undefined;
    return valNode?.type === 'StringLiteral' && valNode['value'] === expectedValue;
  } catch {
    return false;
  }
}

function pickCandidateByColumn(
  candidates: readonly AstSpanNode[],
  targetColumn: number | undefined,
): AstSpanNode | undefined {
  if (candidates.length === 0) return undefined;
  if (targetColumn === undefined || candidates.length === 1) return candidates[0];
  const zeroBased = Math.max(0, targetColumn - 1);
  let best = candidates[0]!;
  let bestDist = Math.abs((best.loc?.start.column ?? 0) - zeroBased);
  for (const cand of candidates.slice(1)) {
    const dist = Math.abs((cand.loc?.start.column ?? 0) - zeroBased);
    if (dist < bestDist) {
      best = cand;
      bestDist = dist;
    }
  }
  return best;
}

export function rewriteJsxElementClassNameAtLine(
  source: string,
  targetLine: number,
  classTokens: readonly string[],
  targetColumn?: number | undefined,
): string | null {
  if (!Number.isInteger(targetLine) || targetLine < 1) return null;
  for (const tok of classTokens) {
    if (!isValidClassToken(tok)) return null;
  }
  const safeJoined = classTokens.join(' ');
  const literal = encodeJsxDoubleQuotedLiteral(safeJoined);

  let ast: ReturnType<typeof parse>;
  try {
    ast = parse(source, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript'],
    });
  } catch {
    return null;
  }

  const candidates: AstSpanNode[] = [];
  collectJsxOpeningElementsOnLine(ast.program, targetLine, candidates);
  const opening = pickCandidateByColumn(candidates, targetColumn);
  if (!opening) return null;

  const nameNode = opening['name'] as AstSpanNode | undefined;
  if (!nameNode || typeof nameNode.end !== 'number') return null;

  const attributes = Array.isArray(opening['attributes']) ? (opening['attributes'] as AstSpanNode[]) : [];
  let classAttr: AstSpanNode | undefined;
  for (const attr of attributes) {
    if (attr.type === 'JSXSpreadAttribute') continue;
    const attrNameNode = attr['name'] as AstSpanNode | undefined;
    if (attrNameNode?.type === 'JSXIdentifier' && attrNameNode['name'] === 'className') {
      if (classAttr !== undefined) return null;
      classAttr = attr;
    }
  }

  let rewritten: string;
  if (classAttr !== undefined) {
    const valNode = classAttr['value'] as AstSpanNode | null | undefined;
    if (valNode === null || valNode === undefined || valNode.type !== 'StringLiteral') {
      return null;
    }
    if (typeof classAttr.start !== 'number' || typeof classAttr.end !== 'number') {
      return null;
    }
    rewritten = `${source.slice(0, classAttr.start)}className=${literal}${source.slice(classAttr.end)}`;
  } else {
    rewritten = `${source.slice(0, nameNode.end)} className=${literal}${source.slice(nameNode.end)}`;
  }

  if (!verifyRewrittenOpeningTagIsSafeStringLiteral(rewritten, targetLine, targetColumn, safeJoined)) {
    return null;
  }
  return rewritten;
}
