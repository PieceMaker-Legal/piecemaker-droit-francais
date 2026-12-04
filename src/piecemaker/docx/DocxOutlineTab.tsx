import type { HeadingInfo } from '@eigenpal/docx-editor-core/utils/headingCollector';

export function DocxOutlineTab({ headings, onSelect }: { headings: HeadingInfo[]; onSelect: (heading: HeadingInfo) => void }) {
  if (headings.length === 0) return <p className="p-4 text-center text-sm text-muted-foreground">Aucun titre dans le document.</p>;
  return (
    <nav aria-label="Table des matières" className="p-2">
      <ul className="space-y-0.5">
        {headings.map((heading) => (
          <li key={heading.pmPos}>
            <button
              type="button"
              onClick={() => onSelect(heading)}
              style={{ paddingLeft: `${0.5 + heading.level * 0.75}rem` }}
              className={`block w-full truncate rounded-md py-1 pr-2 text-left text-sm hover:bg-muted ${heading.level === 0 ? 'font-medium text-foreground' : 'text-muted-foreground'}`}
              title={heading.text}
            >
              {heading.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
