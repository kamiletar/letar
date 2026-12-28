import { horizonInk } from '@/theme/horizon/graphics'
import { Circle, Document, Font, Line, Link, Page, Path, pdf, StyleSheet, Svg, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import type { ReportPdfElement, ReportPdfNode, ReportPdfSnapshot } from './report-pdf-snapshot'

const { ink, muted, border, self: accent } = horizonInk
const family = 'Inter'
const display = 'Cormorant Garamond'
const sectorColors: Record<string, string> = {
  character: '#2465a7',
  neurodivergence: '#007d76',
  triads: '#7e51aa',
  states: '#b05216',
  other: muted,
  everyday: '#b83265',
}
const styles = StyleSheet.create({
  page: { paddingTop: 40, paddingHorizontal: 43, paddingBottom: 45, fontFamily: family, fontSize: 10, color: ink },
  cover: { paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: border, marginBottom: 17 },
  section: { marginBottom: 13 },
  scale: { marginBottom: 9, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: border },
  heading: { fontWeight: 700, marginBottom: 6 },
  title: { fontFamily: display, fontSize: 30, color: ink },
  subtitle: { fontFamily: display, fontSize: 20, color: ink },
  label: { fontSize: 11 },
  paragraph: { marginBottom: 6 },
  brand: { color: horizonInk.action, fontSize: 9, fontWeight: 700 },
  subject: { fontSize: 13 },
  note: { color: muted, fontSize: 9 },
  table: { marginBottom: 7 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: border },
  header: { backgroundColor: horizonInk.panel, fontWeight: 700 },
  cell: { paddingVertical: 4, paddingHorizontal: 5, fontSize: 8.5 },
  small: { marginTop: 2, fontSize: 8, color: muted },
  item: { marginLeft: 9, marginBottom: 4 },
  radar: { alignSelf: 'center', marginBottom: 6 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginBottom: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swatch: { width: 10, height: 2.5 },
  footer: { marginTop: 8, fontSize: 8, color: muted },
  pageNumber: { position: 'absolute', bottom: 23, left: 43, right: 43, textAlign: 'right', fontSize: 8, color: muted },
})

function elements(node: ReportPdfElement) {
  return node.children.filter((child): child is ReportPdfElement => typeof child !== 'string')
}

function inline(nodes: ReportPdfNode[]): ReactNode[] {
  return nodes.map((node, index) => {
    if (typeof node === 'string') { return node }
    if (node.tag === 'strong') { return <Text key={index} style={styles.heading}>{inline(node.children)}</Text> }
    if (node.tag === 'a') { return <Link key={index} src={node.attributes.href}>{inline(node.children)}</Link> }
    return <Text key={index}>{inline(node.children)}</Text>
  })
}

function renderRadar(node: ReportPdfElement, key: number): ReactNode {
  const { attributes: attr, className } = node
  const grid = className === 'report-grid'
  if (node.tag === 'circle') {
    return (
      <Circle
        key={key}
        cx={attr.cx!}
        cy={attr.cy!}
        r={attr.r!}
        stroke={grid ? border : 'none'}
        fill={grid ? 'none' : accent}
      />
    )
  }
  if (node.tag === 'line') {
    return (
      <Line
        key={key}
        x1={attr.x1!}
        y1={attr.y1!}
        x2={attr.x2!}
        y2={attr.y2!}
        stroke={grid ? border : accent}
        strokeWidth={grid ? 0.7 : 2}
      />
    )
  }
  if (node.tag === 'path') {
    return (
      <Path
        key={key}
        d={attr.d!}
        stroke={sectorColors[attr['data-radar-sector']] ?? accent}
        strokeWidth={3}
        fill="none"
      />
    )
  }
  if (node.tag === 'text') {
    return (
      <Text
        key={key}
        x={attr.x!}
        y={attr.y!}
        textAnchor={attr['text-anchor'] === 'middle' ? 'middle' : 'start'}
        style={{ fontFamily: family, fontSize: className === 'report-axis' ? 10 : 8, fill: ink }}
      >
        {node.children.filter((child) => typeof child === 'string').join('')}
      </Text>
    )
  }
  return elements(node).map(renderRadar)
}

const columnWidths = ['9%', '42%', '16%', '13%', '20%']

function renderRow(row: ReportPdfElement, index: number, header = false) {
  return (
    <View key={index} wrap={false} style={header ? [styles.row, styles.header] : styles.row}>
      {elements(row).map((cell, col) => (
        <View key={col} style={[styles.cell, { width: columnWidths[col] }]}>
          <Text>{inline(cell.children.filter((child) => typeof child === 'string' || child.tag !== 'small'))}</Text>
          {elements(cell).filter(({ tag }) => tag === 'small').map((note, i) => (
            <Text key={i} style={styles.small}>{inline(note.children)}</Text>
          ))}
        </View>
      ))}
    </View>
  )
}

function renderBlock(node: ReportPdfElement, key: number): ReactNode {
  const content = () => elements(node).map(renderBlock)
  const { tag, className } = node
  if (tag === 'svg') {
    return (
      <Svg key={key} style={styles.radar} width={350} height={350} viewBox={node.attributes.viewBox}>
        {elements(node).map(renderRadar)}
      </Svg>
    )
  }
  if (tag === 'table') {
    const [head, body] = elements(node)
    const [first, ...rows] = elements(body)
    return (
      <View key={key} style={styles.table}>
        <View wrap={false}>
          {elements(head).map((row, index) => renderRow(row, index, true))}
          {first && renderRow(first, -1)}
        </View>
        {rows.map((row, index) => renderRow(row, index))}
      </View>
    )
  }
  if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
    const size = tag === 'h1' ? styles.title : tag === 'h2' ? styles.subtitle : styles.label
    return <Text key={key} minPresenceAhead={25} style={[styles.heading, size]}>{inline(node.children)}</Text>
  }
  if (className === 'radar-sector-legend') {
    return (
      <View key={key} style={styles.legend}>
        {elements(node).map((item, index) => (
          <View key={index} style={styles.legendItem}>
            <View
              style={[styles.swatch, { backgroundColor: sectorColors[item.attributes['data-radar-sector']] ?? accent }]}
            />
            <Text style={styles.note}>{inline(item.children.filter((child) => typeof child === 'string'))}</Text>
          </View>
        ))}
      </View>
    )
  }
  if (tag === 'p') {
    const variant = className === 'report-brand'
      ? styles.brand
      : className === 'report-subject'
      ? styles.subject
      : styles.note
    return (
      <Text key={key} style={className ? [styles.paragraph, variant] : styles.paragraph}>{inline(node.children)}</Text>
    )
  }
  if (tag === 'li') { return <Text key={key} style={styles.item}>• {inline(node.children)}</Text> }
  if (tag === 'footer') { return <Text key={key} style={styles.footer}>{inline(node.children)}</Text> }
  if (className === 'report-cover') { return <View key={key} wrap={false} style={styles.cover}>{content()}</View> }
  if (className === 'report-scale') { return <View key={key} wrap={false} style={styles.scale}>{content()}</View> }
  // Короткую таблицу не отделяем от заголовка при переносе на новую страницу.
  if (className === 'report-table-section') {
    const [heading, table, ...others] = elements(node)
    if (heading?.tag === 'h2' && table?.tag === 'table' && !others.length) {
      const body = elements(table).find((child) => child.tag === 'tbody')
      if (body && elements(body).length <= 4) {
        return <View key={key} wrap={false} style={styles.section}>{content()}</View>
      }
    }
  }
  if (className === 'report-radar-section') {
    return <View key={key} wrap={false} style={styles.section}>{content()}</View>
  }
  if (tag === 'section') { return <View key={key} style={styles.section}>{content()}</View> }
  return <View key={key}>{content()}</View>
}

self.onmessage = async ({ data }: MessageEvent<ReportPdfSnapshot>) => {
  try {
    Font.register({
      family: display,
      fonts: [{ src: new URL('/fonts/CormorantGaramond-650.ttf', data.origin).href, fontWeight: 700 }],
    })
    Font.register({
      family,
      fonts: [
        { src: new URL('/fonts/Inter-400.ttf', data.origin).href, fontWeight: 400 },
        { src: new URL('/fonts/Inter-700.ttf', data.origin).href, fontWeight: 700 },
      ],
    })
    Font.registerHyphenationCallback((word) => [word])
    const blob = await pdf(
      <Document title={data.title} author="Archetest">
        <Page size="A4" style={styles.page}>
          {elements(data.content).map(renderBlock)}
          <Text
            fixed
            style={styles.pageNumber}
            render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
          />
        </Page>
      </Document>,
    ).toBlob()
    const bytes = await blob.arrayBuffer()
    self.postMessage({ bytes }, { transfer: [bytes] })
  } catch {
    self.postMessage({ failed: true })
  }
}
