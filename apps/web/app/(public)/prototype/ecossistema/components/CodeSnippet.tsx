import type { ReactNode } from 'react';
import styles from '../ecosystem.module.css';

const TOKEN_REGEX =
  /(\/\/[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b(?:function|const|let|var|if|else|return|for|of|null|true|false|new)\b|\b\d+(?:\.\d+)?\b)/g;

const KEYWORDS = new Set([
  'function',
  'const',
  'let',
  'var',
  'if',
  'else',
  'return',
  'for',
  'of',
  'null',
  'true',
  'false',
  'new',
]);

function colorizeLine(line: string, lineIdx: number): ReactNode[] {
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    let color = 'var(--text)';
    if (token.startsWith('//')) {
      color = 'var(--muted)';
    } else if (token.startsWith('"') || token.startsWith("'")) {
      color = 'var(--green)';
    } else if (KEYWORDS.has(token)) {
      color = 'var(--purple-light)';
    } else if (/^\d/.test(token)) {
      color = 'var(--amber)';
    }
    parts.push(
      <span key={`${lineIdx}-${match.index}`} style={{ color }}>
        {token}
      </span>
    );
    lastIndex = TOKEN_REGEX.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

export function CodeSnippet({ code }: { code: string }) {
  const lines = code.split('\n');
  return (
    <pre className={styles.codeBlock}>
      <code>
        {lines.map((line, idx) => (
          <span key={idx} style={{ display: 'block' }}>
            {colorizeLine(line, idx)}
          </span>
        ))}
      </code>
    </pre>
  );
}
