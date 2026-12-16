export interface ReportPdfElement {
  tag: string
  className: string
  attributes: Record<string, string>
  children: ReportPdfNode[]
}

export type ReportPdfNode = ReportPdfElement | string

export interface ReportPdfSnapshot {
  origin: string
  title: string
  content: ReportPdfElement
}

export type ReportPdfReply = { bytes: ArrayBuffer } | { failed: true }

const copiedAttributes = [
  'href',
  'viewBox',
  'cx',
  'cy',
  'r',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'd',
  'text-anchor',
  'data-radar-sector',
]

function snapshotElement(element: Element): ReportPdfElement {
  const children = Array.from(element.childNodes).flatMap<ReportPdfNode>((node) => {
    if (node instanceof Element && !node.hasAttribute('data-print-hide')) {
      return [snapshotElement(node)]
    }
    return node.nodeType === Node.TEXT_NODE && node.textContent ? [node.textContent] : []
  })
  const attributes = Object.fromEntries(copiedAttributes.flatMap((name) => {
    const value = element.getAttribute(name)
    return value === null ? [] : [[name, value]]
  }))
  return {
    tag: element.localName,
    className: element.getAttribute('class') ?? '',
    attributes,
    children,
  }
}

/** Берём только печатный портал: навигация и заметки кабинета находятся вне него. */
export function snapshotResultReport(report: HTMLElement): ReportPdfSnapshot {
  return {
    origin: window.location.origin,
    title: report.querySelector('h1')?.textContent ?? 'Archetest',
    content: snapshotElement(report),
  }
}
