import { useState } from 'react';
import { useI18n } from '../i18n';

const KEYWORDS = new Set([
  'module',
  'public',
  'private',
  'import',
  'theorem',
  'lemma',
  'def',
  'structure',
  'inductive',
  'class',
  'instance',
  'namespace',
  'end',
  'open',
  'section',
  'universe',
  'variable',
  'axiom',
  'where',
  'by',
  'fun',
  'let',
  'in',
  'if',
  'then',
  'else',
  'match',
  'with',
  'have',
  'show',
  'from',
  'calc',
  'forall',
  'exists',
  'Prop',
  'Type',
  'Sort',
]);

const TACTICS = new Set([
  'ring',
  'linarith',
  'nlinarith',
  'omega',
  'simp',
  'exact',
  'apply',
  'intro',
  'intros',
  'rw',
  'rfl',
  'decide',
  'norm_num',
  'positivity',
  'constructor',
  'cases',
  'induction',
  'sorry',
]);

function highlightLine(line: string) {
  const commentIdx = line.indexOf('--');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens = codePart.split(/(\s+|[():,[\]{}.:=])/g);
  return (
    <>
      {tokens.map((tok, i) => {
        if (!tok) return null;
        if (tok === 'sorry') {
          return (
            <span key={i} className="tok-sorry">
              {tok}
            </span>
          );
        }
        if (KEYWORDS.has(tok)) {
          return (
            <span key={i} className="tok-kw">
              {tok}
            </span>
          );
        }
        if (TACTICS.has(tok)) {
          return (
            <span key={i} className="tok-tac">
              {tok}
            </span>
          );
        }
        if (/^\d+$/.test(tok)) {
          return (
            <span key={i} className="tok-num">
              {tok}
            </span>
          );
        }
        return <span key={i}>{tok}</span>;
      })}
      {commentPart && <span className="tok-cmt">{commentPart}</span>}
    </>
  );
}

export function LeanCode({
  code,
  title = 'Lean 4',
  meta,
}: {
  code: string;
  title?: string;
  meta?: string;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const lines = code.replace(/\r\n/g, '\n').split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="code-card">
      <div className="code-header">
        <div>
          <span className="code-title">{title}</span>
          {meta && <span className="code-meta">{meta}</span>}
        </div>
        <button type="button" className="btn btn-sm" onClick={handleCopy}>
          {copied ? t('copied') : t('copy')}
        </button>
      </div>
      <div className="code-body">
        <pre>
          {lines.map((line, idx) => (
            <div className="code-line" key={idx}>
              <span className="code-ln">{idx + 1}</span>
              <span className="code-txt">{highlightLine(line)}</span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}
