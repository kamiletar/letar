import {
  ArrowLeft,
  Captions,
  CaptionsOff,
  EllipsisVertical,
  Gauge,
  Languages,
  ListMusic,
  LockOpen,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react-native'
import type { ReactNode } from 'react'
import { StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native'
import { FadeView } from './FadeView'
import { GradientOverlay } from './GradientOverlay'

type Action = () => void
interface Controls {
  visible: boolean
  title: string
  subtitle: string
  seekBar: ReactNode
  onPanelHeight?: (height: number) => void
  playing: boolean
  captions: boolean
  cover: boolean
  speed: number
  dubbed?: boolean
  back: Action
  lock: Action
  play: Action
  jump: (seconds: number) => void
  previous?: Action
  next?: Action
  audio?: Action
  subtitles?: Action
  language?: Action
  resize: Action
  changeSpeed: Action
  pip?: Action
  more: Action
  moreLabel?: string
}

function Button({ label, action, children, style = styles.vlcButton }: {
  label: string
  action?: Action
  children: ReactNode
  style?: import('react-native').StyleProp<import('react-native').ViewStyle>
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !action }}
      disabled={!action}
      style={[style, !action && styles.vlcButtonDisabled]}
      onPress={action}
    >
      {children}
    </TouchableOpacity>
  )
}

/** Панели Animatrona Mobile. Источники данных и команды остаются у приложения. */
export function PlayerControls(p: Controls) {
  const { width } = useWindowDimensions()
  const narrow = width < (p.language || p.pip ? 720 : 620)
  const controls = (
    <View style={styles.vlcControlsCenter}>
      <Button label="Предыдущая серия" action={p.previous}>
        <SkipBack size={20} color="#fff" />
      </Button>
      <Button label="Назад на 10 секунд" action={() => p.jump(-10)}>
        <Text style={styles.vlcSeekText}>10</Text>
        <SkipBack size={10} color="#fff" />
      </Button>
      <Button label={p.playing ? 'Пауза' : 'Смотреть'} action={p.play} style={styles.vlcPlayButton}>
        {p.playing ? <Pause size={28} color="#fff" /> : <Play size={28} color="#fff" style={{ marginLeft: 3 }} />}
      </Button>
      <Button label="Вперёд на 10 секунд" action={() => p.jump(10)}>
        <Text style={styles.vlcSeekText}>10</Text>
        <SkipForward size={10} color="#fff" />
      </Button>
      <Button label="Следующая серия" action={p.next}>
        <SkipForward size={20} color="#fff" />
      </Button>
    </View>
  )
  return (
    <FadeView visible={p.visible} style={{ zIndex: 200 }} pointerEvents="box-none">
      <View style={styles.headerWrapper}>
        <GradientOverlay position="top" />
        <View style={styles.header}>
          <Button label="К сериям" action={p.back} style={styles.backButton}>
            <ArrowLeft size={22} color="#fff" />
          </Button>
          <View style={styles.headerInfo}>
            <Text style={styles.title} numberOfLines={1}>{p.title}</Text>
            <Text style={styles.subtitle} numberOfLines={1}>{p.subtitle}</Text>
          </View>
          <Button label="Заблокировать управление" action={p.lock} style={styles.headerButton}>
            <LockOpen size={22} color="#fff" />
          </Button>
        </View>
      </View>
      <View
        style={styles.bottomWrapper}
        onLayout={p.onPanelHeight
          ? (e) => p.onPanelHeight?.(e.nativeEvent.layout.height)
          : undefined}
      >
        <GradientOverlay position="bottom" />
        <View style={[styles.bottomControls, narrow && { paddingHorizontal: 6 }]}>
          {p.seekBar}
          {narrow && <View style={{ alignItems: 'center' }}>{controls}</View>}
          <View style={styles.vlcControls}>
            <View style={[styles.vlcControlsGroup, narrow && { gap: 0, flex: 0 }]}>
              <Button label="Субтитры" action={p.subtitles}>
                {p.captions ? <Captions size={22} color="#fff" /> : <CaptionsOff size={22} color="#ccc" />}
              </Button>
              <Button label="Озвучки" action={p.audio}>
                <ListMusic size={22} color="#fff" />
              </Button>
              {p.language && (
                <Button label="Оригинал или озвучка" action={p.language}>
                  <Languages size={22} color={p.dubbed ? '#805AD5' : '#fff'} />
                </Button>
              )}
              <Button label={p.cover ? 'Вписать видео' : 'Заполнить экран'} action={p.resize}>
                {p.cover ? <Minimize2 size={22} color="#fff" /> : <Maximize2 size={22} color="#fff" />}
              </Button>
            </View>
            {!narrow && controls}
            <View style={[styles.vlcControlsGroupRight, narrow && { gap: 0, flex: 0 }]}>
              <Button label="Скорость воспроизведения" action={p.changeSpeed}>
                {p.speed === 1 ? <Gauge size={22} color="#fff" /> : <Text style={styles.vlcSpeedText}>{p.speed}x</Text>}
              </Button>
              {p.pip && (
                <Button label="Картинка в картинке" action={p.pip}>
                  <PictureInPicture2 size={22} color="#fff" />
                </Button>
              )}
              <Button label={p.moreLabel ?? 'Настройки'} action={p.more}>
                <EllipsisVertical size={22} color="#fff" />
              </Button>
            </View>
          </View>
        </View>
      </View>
    </FadeView>
  )
}

const styles = StyleSheet.create({
  headerWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(45, 55, 72, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 12,
    color: '#A0AEC0',
    marginTop: 2,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(45, 55, 72, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomControls: {
    padding: 16,
    paddingBottom: 24,
  },
  // Стили seekbar вынесены в SeekBar.tsx компонент

  // VLC-style контролы
  vlcControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  vlcControlsGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vlcControlsGroupRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  vlcControlsCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  vlcButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vlcButtonDisabled: {
    opacity: 0.4,
  },
  vlcSeekText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  vlcPlayButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vlcSpeedText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
})
