/**
 * Zero-dependency VS Code Dark+ Syntax Highlighter
 * Single-pass tokenizer over RAW source text:
 * - Zero placeholder tokens
 * - Zero re-matching inside HTML tags or entities
 * - Supports Java, Kotlin, Python, SQL, YAML, Caddyfile, and Markdown
 */

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const DECL_KEYWORDS = new Set([
  // Java / Kotlin
  'public', 'private', 'protected', 'final', 'static', 'abstract', 'class',
  'interface', 'enum', 'record', 'extends', 'implements', 'void', 'new', 'this',
  'super', 'boolean', 'int', 'long', 'double', 'float', 'byte', 'short', 'char',
  'null', 'true', 'false', 'fun', 'val', 'var', 'override', 'object', 'companion',
  'data', 'sealed', 'const',
  // Python
  'def', 'async', 'lambda', 'True', 'False', 'None', 'self', 'and', 'or', 'not',
  'is', 'global', 'nonlocal', 'pass',
  // SQL
  'CREATE', 'TABLE', 'INDEX', 'UNIQUE', 'VIEW', 'PRIMARY', 'KEY', 'NOT', 'NULL',
  'DEFAULT', 'REFERENCES', 'CONSTRAINT', 'FOREIGN', 'ON', 'DELETE', 'UPDATE',
  'CASCADE', 'GENERATED', 'BY', 'IDENTITY', 'TIME', 'ZONE', 'CURRENT_TIMESTAMP',
  'AUTO_INCREMENT', 'ENGINE', 'CHARSET', 'CHECK', 'COLLATE', 'EXISTS', 'IF',
  'ALTER', 'ADD', 'INTO', 'VALUES', 'SELECT', 'FROM', 'WHERE', 'ORDER', 'DESC',
  'ASC', 'INSERT', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'GROUP', 'LIMIT', 'COMMENT',
  'USING', 'BTREE', 'NOW',
  // Docker Compose / YAML
  'services', 'image', 'container_name', 'restart', 'healthcheck', 'test', 'build',
  'depends_on', 'condition', 'environment', 'volumes', 'networks', 'ports',
  'interval', 'timeout', 'retries', 'start_period', 'driver', 'context',
  'dockerfile', 'logging', 'options', 'mem_limit', 'cpus', 'env_file',
  // Caddyfile
  'encode', 'handle', 'respond', 'reverse_proxy', 'header_up', 'header',
  'handle_errors', 'rewrite', 'file_server', 'status', 'path', 'log', 'output',
  'file', 'format', 'tls', 'protocols', 'roll_size', 'roll_keep', 'try_files',
  'root', 'uri', 'strip_prefix', 'health_uri', 'health_interval'
]);

const CTRL_KEYWORDS = new Set([
  'return', 'if', 'else', 'elif', 'for', 'while', 'do', 'switch', 'case',
  'try', 'catch', 'finally', 'except', 'throw', 'throws', 'raise', 'await',
  'yield', 'continue', 'break', 'import', 'package', 'from', 'with', 'as',
  'in', 'when'
]);

const KNOWN_TYPES = new Set([
  'String', 'Int', 'Long', 'Double', 'Float', 'Boolean', 'Any', 'Unit', 'Void',
  'List', 'Map', 'Set', 'MutableList', 'MutableSet', 'Optional', 'ResponseEntity',
  'Path', 'UUID', 'Exception', 'RuntimeException', 'Throwable', 'Object',
  'BIGINT', 'INTEGER', 'INT', 'SMALLINT', 'VARCHAR', 'TEXT', 'CHAR', 'BOOLEAN',
  'TIMESTAMP', 'DECIMAL', 'NUMERIC', 'JSONB', 'SERIAL', 'DATE', 'TIMESTAMPTZ',
  'ENUM', 'InnoDB', 'utf8mb4', 'utf8mb4_unicode_ci', 'zstd', 'gzip', 'json'
]);

function detectLang(filename = '') {
  const f = String(filename).toLowerCase();
  if (f.endsWith('.java')) return 'java';
  if (f.endsWith('.kt')) return 'kotlin';
  if (f.endsWith('.py')) return 'python';
  if (f.endsWith('.sql')) return 'sql';
  if (f.endsWith('.yml') || f.endsWith('.yaml')) return 'yaml';
  if (f.includes('caddyfile')) return 'caddy';
  if (f.endsWith('.md')) return 'md';
  return 'generic';
}

function span(cls, text) {
  return `<span class="${cls}">${escapeHtml(text)}</span>`;
}

function findLineCommentStart(line, lang) {
  let inSingle = false;
  let inDouble = false;
  let inBack = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const prev = i > 0 ? line[i - 1] : '';
    const next = i + 1 < line.length ? line[i + 1] : '';

    if (prev === '\\' && (inSingle || inDouble || inBack)) continue;

    if (!inDouble && !inBack && ch === "'" && lang !== 'caddy') {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && !inDouble && ch === '`') {
      inBack = !inBack;
      continue;
    }
    if (!inSingle && !inBack && ch === '"') {
      inDouble = !inDouble;
      continue;
    }

    if (inSingle || inDouble || inBack) continue;

    if ((lang === 'java' || lang === 'kotlin' || lang === 'generic') && ch === '/' && next === '/') {
      if (prev === ':') continue;
      return i;
    }
    if (lang === 'sql' && ch === '-' && next === '-') {
      return i;
    }
    if ((lang === 'python' || lang === 'yaml' || lang === 'caddy' || lang === 'generic') && ch === '#') {
      return i;
    }
  }
  return -1;
}

// Single-pass token regex applied strictly to RAW unescaped code text
const TOKEN_RE = /(f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\$\{[^}]+\})|(@[A-Za-z_][A-Za-z0-9_.]*)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

function tokenizeCode(codePart, lang) {
  let out = '';
  let lastIndex = 0;
  let firstWordSeen = false;
  TOKEN_RE.lastIndex = 0;

  let m;
  while ((m = TOKEN_RE.exec(codePart)) !== null) {
    // Emit untouched raw punctuation/whitespace between tokens
    if (m.index > lastIndex) {
      out += escapeHtml(codePart.slice(lastIndex, m.index));
    }
    const [full, strTok, envTok, annTok, numTok, ident] = m;
    lastIndex = m.index + full.length;

    if (strTok !== undefined) {
      out += span('vsc-str', strTok);
    } else if (envTok !== undefined) {
      out += span('vsc-var', envTok);
    } else if (annTok !== undefined) {
      out += span('vsc-ann', annTok);
    } else if (numTok !== undefined) {
      out += span('vsc-num', numTok);
    } else if (ident !== undefined) {
      // Peek ahead for '(' to distinguish function/method calls
      let p = lastIndex;
      while (p < codePart.length && (codePart[p] === ' ' || codePart[p] === '\t')) p++;
      const isCall = codePart[p] === '(';
      const isYamlKey = lang === 'yaml' && !firstWordSeen && codePart[lastIndex] === ':';

      if (isYamlKey) {
        out += span(DECL_KEYWORDS.has(ident) ? 'vsc-kw' : 'vsc-var', ident);
      } else if (isCall) {
        if (CTRL_KEYWORDS.has(ident)) out += span('vsc-ctrl', ident);
        else if (DECL_KEYWORDS.has(ident)) out += span('vsc-kw', ident);
        else if (KNOWN_TYPES.has(ident) || (/^[A-Z][a-zA-Z0-9_]*$/.test(ident) && ident !== ident.toUpperCase())) {
          out += span('vsc-type', ident);
        } else {
          out += span('vsc-fn', ident);
        }
      } else if (CTRL_KEYWORDS.has(ident)) {
        out += span('vsc-ctrl', ident);
      } else if (DECL_KEYWORDS.has(ident)) {
        out += span('vsc-kw', ident);
      } else if (KNOWN_TYPES.has(ident)) {
        out += span('vsc-type', ident);
      } else if (/^[A-Z][A-Z0-9_]{2,}$/.test(ident)) {
        out += span('vsc-num', ident);
      } else if (/^[A-Z][a-zA-Z0-9_]*$/.test(ident)) {
        out += span('vsc-type', ident);
      } else {
        out += span('vsc-var', ident);
      }
      firstWordSeen = true;
    }
  }

  if (lastIndex < codePart.length) {
    out += escapeHtml(codePart.slice(lastIndex));
  }
  return out;
}

export function highlightCodeLine(rawLine, filename = '') {
  const line = String(rawLine ?? '');
  if (!line) return ' ';

  const lang = detectLang(filename);
  const trimmed = line.trim();

  if (
    trimmed.startsWith('/*') ||
    trimmed.startsWith('<!--') ||
    ((lang === 'java' || lang === 'kotlin' || lang === 'generic') && trimmed.startsWith('*') && !trimmed.startsWith('*/')) ||
    trimmed === '*/'
  ) {
    return span('vsc-cmt', line);
  }

  const commentIdx = findLineCommentStart(line, lang);
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  let result = tokenizeCode(codePart, lang);
  if (commentPart) {
    result += span('vsc-cmt', commentPart);
  }
  return result;
}
