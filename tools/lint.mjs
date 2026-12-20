// Перевірка стилю та синтаксису без сторонніх залежностей.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MAX_LINE = 100;

const RULES = [
  { id: 'max-len', test: (line) => line.length > MAX_LINE },
  { id: 'trailing-space', test: (line) => /[ \t]+$/.test(line) },
  { id: 'no-tabs', test: (line) => line.includes('\t') },
  { id: 'no-var', test: (line) => /^\s*var\s/.test(line) },
  { id: 'eqeqeq', test: (line) => /[^=!<>]==[^=]|!=[^=]/.test(line) },
  { id: 'no-debugger', test: (line) => /^\s*debugger\b/.test(line) },
];

function files(path) {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path)
    .flatMap((entry) => files(join(path, entry)))
    .filter((file) => /\.m?js$/.test(file));
}

// Рядки й регулярні вирази не повинні спричиняти хибні спрацювання eqeqeq.
function withoutLiterals(line) {
  const literals = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`[^`]*`|\/(?:\\.|[^/\\])+\/[a-z]*/g;
  return line.replace(literals, "''");
}

function check(file) {
  const text = readFileSync(file, 'utf8');
  const problems = text.split(/\r?\n/).flatMap((line, index) =>
    RULES.filter((rule) => rule.test(rule.id === 'eqeqeq' ? withoutLiterals(line) : line)).map(
      (rule) => `${file}:${index + 1}  ${rule.id}`,
    ),
  );
  if (!text.endsWith('\n')) problems.push(`${file}  eol-last`);
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    problems.push(`${file}  syntax: ${String(error.stderr).trim().split('\n')[0]}`);
  }
  return problems;
}

const targets = process.argv.slice(2).flatMap(files);
const problems = targets.flatMap(check);
for (const problem of problems) process.stdout.write(`${problem}\n`);
process.stdout.write(`Перевірено файлів: ${targets.length}, порушень: ${problems.length}\n`);
process.exit(problems.length ? 1 : 0);
