import { Film } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Image, NativeModules, StyleSheet, Text, View } from 'react-native'
import { accent } from './brand'
import { clock } from './continuation'
import type { Tile } from './grid'

let sequence = 0
type Frame = { jpeg: string | null; seconds: number; height: number }
const port: { preview: (id: string, token: number) => Promise<Frame | null>; cancelPreview: (token: number) => void } =
  NativeModules.SeasonFolder

function Cell({ id, single }: { id: string; single: boolean }) {
  const [frame, setFrame] = useState<Frame | null>(null)
  useEffect(() => {
    let active = true
    const token = ++sequence
    void port.preview(id, token).then((value) => {
      if (active) { setFrame(value) }
    }).catch(() => undefined)
    return () => {
      active = false
      port.cancelPreview(token)
    }
  }, [id])
  return (
    <View style={styles.cell}>
      {frame?.jpeg
        ? (
          <Image
            style={StyleSheet.absoluteFill}
            source={{ uri: 'data:image/jpeg;base64,' + frame.jpeg }}
            resizeMode="cover"
          />
        )
        : <Film size={20} color="#9aa3b6" />}
      {single && frame && frame.height > 0 && (
        <Text style={[styles.badge, { top: 5, left: 5 }]}>{frame.height >= 720 ? frame.height + 'p' : 'SD'}</Text>
      )}
      {single && frame && frame.seconds > 0 && (
        <Text style={[styles.badge, { bottom: 6, right: 6 }]}>{clock(frame.seconds)}</Text>
      )}
    </View>
  )
}

export function Preview({ tile, progress }: { tile: Tile; progress: number }) {
  const covers = tile.covers
  return (
    <View style={styles.cover}>
      {[covers.slice(0, 2), covers.slice(2)].map((row, i) =>
        row.length > 0 && (
          <View key={i} style={styles.row}>
            {row.map((v) => <Cell key={v.id} id={v.id} single={covers.length === 1} />)}
          </View>
        )
      )}
      {progress > 0 && (
        <View style={[styles.progress, { width: (Math.min(1, progress) * 100 + '%') as `${number}%` }]} />
      )}
    </View>
  )
}
const styles = StyleSheet.create({
  cover: { aspectRatio: 1.62, backgroundColor: '#edf0f6', borderRadius: 6, overflow: 'hidden' },
  row: { flex: 1, flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  badge: {
    position: 'absolute',
    color: 'white',
    fontSize: 11,
    fontWeight: '500',
    backgroundColor: '#0009',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
  },
  progress: { position: 'absolute', bottom: 0, left: 0, height: 3, backgroundColor: accent },
})
