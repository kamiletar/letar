import { useState } from 'react'
import { Alert, Linking, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native'
import { rendererRelease } from './rendererRelease'

const { version } = require('../package.json') as { version: string }
type Notice = { name: string; version: string; text: string; source?: string; android?: string[] }

export function About() {
  const [visible, setVisible] = useState(false)
  const [selected, select] = useState<Notice | null>(null)
  function back() {
    if (selected) { select(null) }
    else { setVisible(false) }
  }
  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setVisible(true)} style={s.button}>
        <Text style={s.link}>О приложении</Text>
      </Pressable>
      {visible && (
        <Modal visible onRequestClose={back}>
          <View style={s.screen}>
            <Pressable accessibilityRole="button" onPress={back} style={s.button}>
              <Text style={s.link}>{selected ? '‹ О приложении' : '‹ Назад'}</Text>
            </Pressable>
            {selected
              ? (
                <ScrollView key="notice" contentContainerStyle={s.body}>
                  <Text accessibilityRole="header" style={s.title}>{selected.name} {selected.version}</Text>
                  {selected.source && <Text selectable style={s.link}>{selected.source}</Text>}
                  <Text selectable style={s.text}>{selected.text}</Text>
                  {selected.android && <Text selectable style={s.text}>{selected.android.join('\n')}</Text>}
                </ScrollView>
              )
              : (
                <ScrollView key="about" contentContainerStyle={s.body}>
                  <Text accessibilityRole="header" style={s.title}>Animatrona Player</Text>
                  <Text selectable style={s.link}>Версия {version}</Text>
                  <Text accessibilityRole="header" style={s.heading}>Поддержка</Text>
                  <Text selectable style={s.link}>kami@letar.best</Text>
                  <Text accessibilityRole="header" style={s.heading}>Доступ к файлам</Text>
                  <Text style={s.text}>
                    Плеер читает выбранную папку и её подпапки. Видео, звук, субтитры и шрифты обрабатываются на
                    устройстве. Миниатюры хранятся в памяти. Если выбрать облачную папку, её поставщик может
                    использовать интернет.
                  </Text>
                  <Text accessibilityRole="header" style={s.heading}>История и настройки</Text>
                  <Text style={s.text}>
                    На устройстве сохраняются ссылки на файлы, недавние папки, позиции просмотра и выбор дорожек. Для
                    оформления субтитров плеер временно копирует шрифты в свой кэш.
                  </Text>
                  <Text style={s.text}>
                    В разделе «Ещё» нажмите «Забыть папку», чтобы удалить её настройки и отозвать доступ. «Очистить
                    историю» удалит все позиции и настройки и отзовёт доступ ко всем папкам. Исходные файлы сохранятся.
                  </Text>
                  <Text accessibilityRole="header" style={s.heading}>Исходный код libass</Text>
                  <Pressable
                    accessibilityRole="link"
                    style={s.row}
                    onPress={() => {
                      Linking.openURL(rendererRelease).catch(() => {
                        Alert.alert(
                          'Не удалось открыть GitHub',
                          'Скопируйте адрес под ссылкой и откройте его в браузере.',
                        )
                      })
                    }}
                  >
                    <Text style={s.link}>Открыть комплект libass на GitHub ↗</Text>
                  </Pressable>
                  <Text selectable style={s.text}>{rendererRelease}</Text>
                  <Text accessibilityRole="header" style={s.heading}>Лицензии компонентов</Text>
                  {([
                    ...require('./notices.json'),
                    ...require('@letar/exoplayer-ass/android/src/main/assets/animatrona-ass.json'),
                  ] as Notice[]).map((item) => (
                    <Pressable
                      accessibilityRole="button"
                      key={item.name}
                      style={s.row}
                      onPress={() => select(item)}
                    >
                      <Text style={[s.link, { flexShrink: 1 }]}>{item.name} {item.version}</Text>
                      <Text style={s.link}>›</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
          </View>
        </Modal>
      )}
    </>
  )
}
const s = StyleSheet.create({
  screen: { flex: 1, paddingTop: StatusBar.currentHeight ?? 24, backgroundColor: '#10121a' },
  button: { paddingVertical: 16, paddingHorizontal: 24, alignSelf: 'flex-start' },
  body: { paddingHorizontal: 24, paddingBottom: 48, gap: 12, maxWidth: 760, width: '100%', alignSelf: 'center' },
  title: { fontSize: 26, fontWeight: '700', color: '#f7f8ff' },
  heading: { fontSize: 19, fontWeight: '600', color: '#f7f8ff', marginTop: 10 },
  text: { fontSize: 16, lineHeight: 24, color: '#c0c5d5' },
  link: { fontSize: 16, color: '#aac6ff', fontWeight: '600' },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderColor: '#313746',
  },
})
