'use client';

import React, { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';

interface CodeBlockProps {
  language: string;
  value: string;
}

const dossierPrismTheme: Record<string, React.CSSProperties> = {
  'code[class*="language-"]': {
    color: 'var(--ink)',
    background: 'transparent',
    fontFamily: 'var(--font-geist-mono), ui-monospace, monospace',
    fontSize: '13px',
    lineHeight: '1.65',
    textAlign: 'left',
    whiteSpace: 'pre',
    wordSpacing: 'normal',
    wordBreak: 'normal',
    tabSize: 2,
  },
  'pre[class*="language-"]': {
    color: 'var(--ink)',
    background: 'transparent',
    fontFamily: 'var(--font-geist-mono), ui-monospace, monospace',
    fontSize: '13px',
    lineHeight: '1.65',
    margin: 0,
    padding: 0,
    overflow: 'auto',
  },
  comment: { color: 'var(--ink-50)', fontStyle: 'italic' },
  prolog: { color: 'var(--ink-50)' },
  doctype: { color: 'var(--ink-50)' },
  cdata: { color: 'var(--ink-50)' },
  punctuation: { color: 'var(--ink-70)' },
  property: { color: 'var(--copper)' },
  tag: { color: 'var(--copper)' },
  boolean: { color: 'var(--blue)' },
  number: { color: 'var(--copper)' },
  constant: { color: 'var(--blue)' },
  symbol: { color: 'var(--blue)' },
  deleted: { color: 'var(--ink-50)' },
  selector: { color: 'var(--green)' },
  'attr-name': { color: 'var(--copper)' },
  string: { color: 'var(--green)' },
  char: { color: 'var(--green)' },
  builtin: { color: 'var(--blue)' },
  inserted: { color: 'var(--green)' },
  operator: { color: 'var(--ink-70)' },
  entity: { color: 'var(--copper)', cursor: 'help' },
  url: { color: 'var(--blue)' },
  variable: { color: 'var(--ink)' },
  atrule: { color: 'var(--copper)' },
  'attr-value': { color: 'var(--green)' },
  function: { color: 'var(--blue)' },
  'class-name': { color: 'var(--ink)' },
  keyword: { color: 'var(--copper)' },
  regex: { color: 'var(--green)' },
  important: { color: 'var(--copper)', fontWeight: '600' },
  bold: { fontWeight: '600' },
  italic: { fontStyle: 'italic' },
};

const CodeBlock: React.FC<CodeBlockProps> = ({ language, value }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <div className="not-prose my-7 rounded-[var(--radius-card)] bg-[var(--surface)] border border-[var(--line)] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--line)] bg-[var(--surface-2)]">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink-50)] select-none">
          {language || 'text'}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-70)] hover:text-[var(--copper)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-2)]"
          aria-label="Copy code"
        >
          {copied ? (
            <span className="text-[var(--green)]">Copied</span>
          ) : (
            <span>Copy</span>
          )}
        </button>
      </div>

      <div className="overflow-x-auto p-4">
        <SyntaxHighlighter
          language={language}
          style={dossierPrismTheme}
          customStyle={{
            margin: 0,
            padding: 0,
            background: 'transparent',
            fontSize: '13px',
            lineHeight: '1.65',
            fontFamily: 'var(--font-geist-mono), ui-monospace, monospace',
          }}
          wrapLines
          showLineNumbers={false}
        >
          {value}
        </SyntaxHighlighter>
      </div>
    </div>
  );
};

export default CodeBlock;
