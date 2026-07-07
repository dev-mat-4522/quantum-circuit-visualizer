import katex from "katex"
import "katex/dist/katex.min.css"

/** Server-rendered KaTeX. Inline by default; block for display equations. */
export function Math({ tex, block = false }: { tex: string; block?: boolean }) {
  const html = katex.renderToString(tex, {
    displayMode: block,
    throwOnError: false,
    output: "html",
  })
  if (block) {
    return (
      <div
        className="my-3 overflow-x-auto text-foreground"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: html }}
      />
    )
  }
  return (
    <span
      className="text-foreground"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
