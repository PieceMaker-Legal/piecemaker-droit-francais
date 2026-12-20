import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';

const MARKDOWN_PLUGINS = [remarkGfm, remarkBreaks];

export function CommentMarkdown({ children }: { children: string }) {
  return <div className="docx-comment-markdown"><ReactMarkdown remarkPlugins={MARKDOWN_PLUGINS}>{children}</ReactMarkdown></div>;
}
