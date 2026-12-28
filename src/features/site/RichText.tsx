import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import { isSafeLink } from './model'

const INLINE = /\*\*(.+?)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g

/** Makes **bold** and [links](https://…) of one line. */
function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = []
  let at = 0
  for (const match of text.matchAll(INLINE)) {
    const [whole, bold, label, url = ''] = match
    parts.push(text.slice(at, match.index))
    at = match.index + whole.length
    const key = match.index
    const link = 'font-bold text-brand hover:underline'
    if (bold) parts.push(<strong key={key}>{bold}</strong>)
    else if (!isSafeLink(url)) parts.push(label)
    else if (url.startsWith('/')) {
      parts.push(
        <Link key={key} to={url} className={link}>
          {label}
        </Link>,
      )
    } else {
      parts.push(
        <a key={key} href={url} rel="noopener" className={link}>
          {label}
        </a>,
      )
    }
  }
  return [...parts, text.slice(at)]
}

/**
 * Lays out text typed by the owner: "## " starts a heading, "- " a list item, and an empty line a
 * new paragraph. It never becomes HTML, so nothing in it can run.
 */
export function RichText({ text }: { text: string }) {
  const blocks: { kind: 'heading' | 'list' | 'text'; lines: string[] }[] = []
  let open = false
  for (const line of text.split(/\r?\n/).map((it) => it.trim())) {
    const heading = /^#{1,3}\s+(.+)/.exec(line)?.[1]
    const item = /^[-*]\s+(.+)/.exec(line)?.[1]
    if (heading) blocks.push({ kind: 'heading', lines: [heading] })
    else if (line) {
      const kind = item ? 'list' : 'text'
      const last = blocks.at(-1)
      if (open && last?.kind === kind) last.lines.push(item ?? line)
      else blocks.push({ kind, lines: [item ?? line] })
    }
    open = line !== '' && !heading
  }

  return (
    <div className="space-y-4 leading-relaxed break-words">
      {blocks.map(({ kind, lines }, index) =>
        kind === 'heading' ? (
          <h2 key={index} className="pt-4 text-xl font-bold first:pt-0">
            {inline(lines[0]!)}
          </h2>
        ) : kind === 'list' ? (
          <ul key={index} className="list-disc space-y-2 ps-6">
            {lines.map((line, at) => (
              <li key={at}>{inline(line)}</li>
            ))}
          </ul>
        ) : (
          <p key={index}>
            {lines.map((line, at) => (
              <Fragment key={at}>
                {at > 0 && <br />}
                {inline(line)}
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  )
}
