export type TokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'keyword'
  | 'decorator'
  | 'number'
  | 'builtin';

export interface CodeToken {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set([
  'from',
  'import',
  'as',
  'def',
  'async',
  'await',
  'class',
  'return',
  'if',
  'elif',
  'else',
  'for',
  'in',
  'while',
  'try',
  'except',
  'finally',
  'raise',
  'with',
  'and',
  'or',
  'not',
  'is',
  'pass',
  'True',
  'False',
  'None',
  'assert',
  'lambda',
]);

const BUILTINS = new Set([
  'str',
  'int',
  'float',
  'bool',
  'list',
  'dict',
  'set',
  'len',
  'range',
  'isinstance',
  'getattr',
  'super',
  'SystemExit',
  'Exception',
  'RuntimeError',
  'Optional',
]);

/**
 * Lightweight line-by-line Python tokenizer (zero external dependencies).
 */
export function tokenizePythonLine(line: string, inTripleString: boolean): {
  tokens: CodeToken[];
  inTripleString: boolean;
} {
  const tokens: CodeToken[] = [];
  let i = 0;
  let triple = inTripleString;

  if (triple) {
    const endIdx = line.indexOf('"""');
    if (endIdx === -1) {
      return { tokens: [{ kind: 'string', text: line }], inTripleString: true };
    }
    tokens.push({ kind: 'string', text: line.slice(0, endIdx + 3) });
    i = endIdx + 3;
    triple = false;
  }

  while (i < line.length) {
    const rest = line.slice(i);

    if (rest.startsWith('#')) {
      tokens.push({ kind: 'comment', text: rest });
      break;
    }

    if (rest.startsWith('"""')) {
      const nextEnd = line.indexOf('"""', i + 3);
      if (nextEnd === -1) {
        tokens.push({ kind: 'string', text: rest });
        triple = true;
        break;
      }
      tokens.push({ kind: 'string', text: line.slice(i, nextEnd + 3) });
      i = nextEnd + 3;
      continue;
    }

    const ch = line[i];

    // Prefixed strings (f"", r"", rf"")
    if ((ch === 'f' || ch === 'r') && (line[i + 1] === '"' || line[i + 1] === "'")) {
      const quote = line[i + 1];
      let j = i + 2;
      while (j < line.length) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      tokens.push({ kind: 'string', text: line.slice(i, j) });
      i = j;
      continue;
    }

    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === ch) {
          j++;
          break;
        }
        j++;
      }
      tokens.push({ kind: 'string', text: line.slice(i, j) });
      i = j;
      continue;
    }

    if (ch === '@' && (i === 0 || /^\s+$/.test(line.slice(0, i)))) {
      let j = i + 1;
      while (j < line.length && /[a-zA-Z0-9_.]/.test(line[j])) j++;
      tokens.push({ kind: 'decorator', text: line.slice(i, j) });
      i = j;
      continue;
    }

    if (/[0-9]/.test(ch)) {
      let j = i;
      if (ch === '0' && (line[i + 1] === 'x' || line[i + 1] === 'X')) {
        j += 2;
        while (j < line.length && /[0-9a-fA-F]/.test(line[j])) j++;
      } else {
        while (j < line.length && /[0-9._]/.test(line[j])) j++;
      }
      tokens.push({ kind: 'number', text: line.slice(i, j) });
      i = j;
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      if (KEYWORDS.has(word)) {
        tokens.push({ kind: 'keyword', text: word });
      } else if (BUILTINS.has(word)) {
        tokens.push({ kind: 'builtin', text: word });
      } else {
        tokens.push({ kind: 'plain', text: word });
      }
      i = j;
      continue;
    }

    tokens.push({ kind: 'plain', text: ch });
    i++;
  }

  return { tokens, inTripleString: triple };
}
