const SAFE_CLASS_TOKEN_RE = /^[A-Za-z0-9_:./[\]#%()-]{1,128}$/;
const JSX_TAG_START_RE = /<([A-Za-z_$][A-Za-z0-9_$.:-]*)/g;
const IDENT_CHAR_RE = /[A-Za-z0-9_$-]/;

export function isValidClassToken(token: string): boolean {
  return SAFE_CLASS_TOKEN_RE.test(token);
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

function lineStartOffset(source: string, lineNumber1Based: number): number | null {
  if (!Number.isInteger(lineNumber1Based) || lineNumber1Based < 1) return null;
  if (lineNumber1Based === 1) return 0;
  let currentLine = 1;
  for (let i = 0; i < source.length; i++) {
    if (source.charCodeAt(i) === 10) {
      currentLine += 1;
      if (currentLine === lineNumber1Based) return i + 1;
    }
  }
  return null;
}

function skipQuoted(source: string, startQuoteIdx: number): number {
  const quote = source[startQuoteIdx];
  let i = startQuoteIdx + 1;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === quote) return i + 1;
    i += 1;
  }
  return source.length;
}

function skipBalancedBraces(source: string, openBraceIdx: number): number {
  let depth = 1;
  let i = openBraceIdx + 1;
  while (i < source.length && depth > 0) {
    const ch = source[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      i = skipQuoted(source, i);
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    i += 1;
  }
  return i;
}

export function rewriteJsxElementClassNameAtLine(
  source: string,
  targetLine: number,
  classTokens: readonly string[],
): string | null {
  for (const tok of classTokens) {
    if (!isValidClassToken(tok)) return null;
  }
  const safeValue = classTokens.join(' ');
  const lineStart = lineStartOffset(source, targetLine);
  if (lineStart === null) return null;

  const nextNl = source.indexOf('\n', lineStart);
  const lineEnd = nextNl === -1 ? source.length : nextNl;

  JSX_TAG_START_RE.lastIndex = lineStart;
  const tagMatch = JSX_TAG_START_RE.exec(source);
  if (!tagMatch || tagMatch.index > lineEnd) return null;

  const tagNameEnd = tagMatch.index + tagMatch[0].length;
  let i = tagNameEnd;

  while (i < source.length) {
    const ch = source[i]!;
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      i += 1;
      continue;
    }
    if (ch === '>') {
      return `${source.slice(0, tagNameEnd)} className="${safeValue}"${source.slice(tagNameEnd)}`;
    }
    if (ch === '/' && source[i + 1] === '>') {
      return `${source.slice(0, tagNameEnd)} className="${safeValue}"${source.slice(tagNameEnd)}`;
    }
    if (ch === '{') {
      i = skipBalancedBraces(source, i);
      continue;
    }
    if (!IDENT_CHAR_RE.test(ch)) return null;

    const attrStart = i;
    while (i < source.length && IDENT_CHAR_RE.test(source[i]!)) i += 1;
    const attrName = source.slice(attrStart, i);

    while (i < source.length && (source[i] === ' ' || source[i] === '\t' || source[i] === '\r' || source[i] === '\n')) {
      i += 1;
    }

    if (source[i] !== '=') {
      if (attrName === 'className') return null;
      continue;
    }
    i += 1;
    while (i < source.length && (source[i] === ' ' || source[i] === '\t' || source[i] === '\r' || source[i] === '\n')) {
      i += 1;
    }

    const valChar = source[i];
    if (valChar === '"' || valChar === "'") {
      const attrEnd = skipQuoted(source, i);
      if (attrName === 'className') {
        return `${source.slice(0, attrStart)}className="${safeValue}"${source.slice(attrEnd)}`;
      }
      i = attrEnd;
      continue;
    }
    if (valChar === '{') {
      if (attrName === 'className') return null;
      i = skipBalancedBraces(source, i);
      continue;
    }
    return null;
  }

  return null;
}
