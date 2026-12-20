// Цикломатична складність, довжина та вкладеність функцій.
// CC = 1 + кількість if, for, while, case, catch, &&, ||, ?? і тернарних операторів.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const PUNCTUATORS = [
  '===', '!==', '...', '&&=', '||=', '??=', '==', '!=', '&&', '||', '??', '?.', '=>',
  '++', '--', '<=', '>=', '+=', '-=', '*=', '/=', '**',
];
const DECISION_WORDS = new Set(['if', 'for', 'while', 'case', 'catch']);
const DECISION_MARKS = new Set(['&&', '||', '??', '&&=', '||=', '??=', '?']);
const NOT_A_NAME = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'return']);
const BLOCK_WORDS = new Set(['if', 'for', 'while', 'switch']);

const TOKEN_RULES = [
  ['skip', /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
  ['string', /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/y],
  ['word', /#?[\p{L}_$][\p{L}\p{N}_$]*/uy],
  ['number', /\d[\d_.]*/y],
];
const REGEX = /\/(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\\n[])+\/[a-z]*/y;

function matchAt(pattern, source, position) {
  pattern.lastIndex = position;
  const found = pattern.exec(source);
  return found ? found[0] : null;
}

function regexAllowed(previous) {
  if (!previous) return true;
  if (previous.type === 'word') return previous.value === 'return';
  return previous.type === 'mark' && !')]}'.includes(previous.value);
}

// Шаблонний рядок: текст пропускаємо, а вирази ${...} розбираємо як звичайний код.
function readTemplate(source, start, tokens, line) {
  let position = start + 1;
  while (source[position] !== '`') {
    if (source.startsWith('${', position)) {
      let depth = 1;
      let end = position + 2;
      while (depth > 0) {
        if (source[end] === '{') depth += 1;
        if (source[end] === '}') depth -= 1;
        end += 1;
      }
      tokens.push(...tokenize(source.slice(position + 2, end - 1), line));
      position = end;
    } else {
      position += source[position] === '\\' ? 2 : 1;
    }
  }
  return position + 1;
}

function nextToken(source, position, previous) {
  for (const [type, pattern] of TOKEN_RULES) {
    const value = matchAt(pattern, source, position);
    if (value) return { type, value };
  }
  if (source[position] === '/' && regexAllowed(previous)) {
    const value = matchAt(REGEX, source, position);
    if (value) return { type: 'regex', value };
  }
  const mark = PUNCTUATORS.find((item) => source.startsWith(item, position));
  return { type: 'mark', value: mark ?? source[position] };
}

export function tokenize(source, firstLine = 1) {
  const tokens = [];
  let position = 0;
  let line = firstLine;
  while (position < source.length) {
    let end;
    if (source[position] === '`') {
      end = readTemplate(source, position, tokens, line);
    } else {
      const { type, value } = nextToken(source, position, tokens.at(-1));
      end = position + value.length;
      if (type !== 'skip') tokens.push({ type, value, line });
    }
    line += source.slice(position, end).split('\n').length - 1;
    position = end;
  }
  return tokens;
}

function closingIndex(tokens, open, [left, right]) {
  let depth = 0;
  for (let index = open; index < tokens.length; index += 1) {
    if (tokens[index].value === left) depth += 1;
    if (tokens[index].value === right) depth -= 1;
    if (depth === 0) return index;
  }
  return tokens.length - 1;
}

function bodyStart(tokens, index) {
  const name = tokens[index];
  if (name.type !== 'word' || NOT_A_NAME.has(name.value)) return -1;
  if (tokens[index + 1]?.value !== '(' || tokens[index - 1]?.value === '.') return -1;
  const afterParams = closingIndex(tokens, index + 1, '()') + 1;
  return tokens[afterParams]?.value === '{' ? afterParams : -1;
}

function maxNesting(body) {
  const stack = [];
  let pending = false;
  let deepest = 0;
  for (const token of body) {
    if (BLOCK_WORDS.has(token.value) || token.value === 'else' || token.value === 'try') {
      pending = true;
    } else if (token.value === '{') {
      stack.push(pending);
      pending = false;
      deepest = Math.max(deepest, stack.filter(Boolean).length);
    } else if (token.value === '}') {
      stack.pop();
    }
  }
  return deepest;
}

function isDecision(token) {
  if (token.type === 'word') return DECISION_WORDS.has(token.value);
  return token.type === 'mark' && DECISION_MARKS.has(token.value);
}

export function analyse(source) {
  const tokens = tokenize(source);
  const functions = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const open = bodyStart(tokens, index);
    if (open < 0) continue;
    const close = closingIndex(tokens, open, '{}');
    const body = tokens.slice(open + 1, close);
    functions.push({
      name: tokens[index].value,
      cc: 1 + body.filter(isDecision).length,
      lines: tokens[close].line - tokens[index].line + 1,
      nesting: maxNesting(body),
    });
    index = close;
  }
  return functions;
}

function sourceFiles(path) {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path)
    .flatMap((entry) => sourceFiles(join(path, entry)))
    .filter((file) => /\.m?js$/.test(file))
    .sort();
}

function report(root) {
  return sourceFiles(root).flatMap((file) =>
    analyse(readFileSync(file, 'utf8')).map((item) => ({
      file: relative(process.cwd(), file).replaceAll('\\', '/'),
      ...item,
    })),
  );
}

const rows = report(process.argv[2] ?? 'src');
const average = rows.reduce((sum, row) => sum + row.cc, 0) / rows.length;

if (process.argv.includes('--json')) {
  process.stdout.write(JSON.stringify({ rows, average }));
} else {
  const head = `${'Файл'.padEnd(22)}${'Функція'.padEnd(26)}Рядків  CC  Вкладеність`;
  process.stdout.write(`${head}\n`);
  for (const row of rows) {
    process.stdout.write(
      `${row.file.padEnd(22)}${row.name.padEnd(26)}${String(row.lines).padStart(6)}`
        + `${String(row.cc).padStart(4)}${String(row.nesting).padStart(13)}\n`,
    );
  }
  process.stdout.write(`Функцій: ${rows.length}, середня CC: ${average.toFixed(2)}\n`);
}
