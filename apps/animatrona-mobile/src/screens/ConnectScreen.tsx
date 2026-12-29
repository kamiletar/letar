/**
 * Экран подключения — добавление Desktop или Tracker сервера
 *
 * Режимы:
 * - initial: первый запуск (нет серверов)
 * - add: добавление дополнительного сервера (кнопка "Назад")
 */

import { useNavigation, useRoute } from '@react-navigation/native'
import { ScanLine } from 'lucide-react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { QRScannerModal, type QRScanResult } from '@/components/QRScannerModal'
import { useServersStore } from '@/store/servers'
import type { ServerType } from '@/types/server'
import { logger } from '@/utils/logger'

export function ConnectScreen() {
  const navigation = useNavigation()
  const route = useRoute()
  const mode = (route.params as { mode?: 'initial' | 'add' } | undefined)?.mode ?? 'initial'

  const [serverType, setServerType] = useState<ServerType>('desktop')
  const [serverUrl, setServerUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [serverName, setServerName] = useState('')
  const [isConnecting, setIsConnecting] = useState(false)
  const [showScanner, setShowScanner] = useState(false)

  const form = useRef<ScrollViewInstance>(null)
  // При полноэкранной раскладке Android может оставить поле под клавиатурой.
  const revealInput = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput()
    if (input && Keyboard.isVisible()) {
      // Оставляем место под полем для кнопки и системной панели навигации.
      form.current?.scrollResponderScrollNativeHandleToKeyboard(input, 116, true)
    }
  }, [])
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', revealInput)
    return () => subscription.remove()
  }, [revealInput])

  const addServer = useServersStore((state) => state.addServer)
  const setActiveServer = useServersStore((state) => state.setActiveServer)

  // Подключение к серверу
  const handleConnect = useCallback(async () => {
    if (isConnecting) { return }
    if (!serverUrl.trim()) {
      Alert.alert('Ошибка', 'Укажите адрес сервера')
      return
    }

    if (serverType === 'tracker' && !apiKey.trim()) {
      Alert.alert('Ошибка', 'Вставьте ключ API из профиля Tracker')
      return
    }

    setIsConnecting(true)

    // Desktop: http по умолчанию (локальная сеть), Tracker: https
    let url = serverUrl.trim()
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = serverType === 'tracker' ? `https://${url}` : `http://${url}`
    }
    url = url.replace(/\/+$/, '')
    const name = serverName.trim() || (serverType === 'desktop' ? 'Desktop' : 'Tracker')
    const key = serverType === 'tracker' ? apiKey.trim() : undefined

    // Проверяем подключение ДО добавления сервера
    // (иначе RootNavigator переключит экран при servers.length > 0)
    try {
      const headers: Record<string, string> = { Accept: 'application/json' }
      if (key) { headers['Authorization'] = `Bearer ${key}` }

      const endpoint = serverType === 'desktop' ? `${url}/api/status` : `${url}/api/anime?limit=1`

      logger.log('[ConnectScreen] Проверка подключения:', endpoint)
      const response = await fetch(endpoint, { method: 'GET', headers })
      logger.log('[ConnectScreen] Ответ:', response.status)

      if (!response.ok) {
        const errorText = response.status === 401
          ? 'Проверьте ключ API в профиле Tracker'
          : `Сервер вернул ошибку: ${response.status}`
        throw new Error(errorText)
      }

      // Для Desktop проверяем server.isRunning
      if (serverType === 'desktop') {
        const data = await response.json()
        if (!data.server?.isRunning) {
          throw new Error('Сервер не запущен')
        }
      }

      // Успех — добавляем сервер
      const server = addServer({ name, type: serverType, url, apiKey: key })
      setActiveServer(server.id)
      useServersStore.getState().setConnectionStatus('connected')
      logger.log('[ConnectScreen] Сервер добавлен:', server.name, server.id)

      setIsConnecting(false)

      if (mode === 'add') {
        navigation.goBack()
      } else {
        // Initial mode — переходим на Library
        navigation.reset({ index: 0, routes: [{ name: 'Library' as never }] })
      }
    } catch (error) {
      setIsConnecting(false)
      const message = error instanceof Error ? error.message : 'Ошибка соединения'
      console.warn('[ConnectScreen] Ошибка подключения:', message)
      Alert.alert(
        'Не удалось подключиться',
        error instanceof TypeError ? 'Проверьте адрес сервера и подключение к сети.' : message,
      )
    }
  }, [isConnecting, serverUrl, apiKey, serverName, serverType, addServer, setActiveServer, mode, navigation])

  // Обработка результата QR-сканирования — заполняем форму
  const handleQRScan = useCallback((result: QRScanResult) => {
    setShowScanner(false)
    setServerType(result.type)
    setServerUrl(result.url)
    setApiKey(result.apiKey ?? '')
  }, [])

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior="padding" style={styles.container}>
        <ScrollView
          ref={form}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
        >
          {/* Кнопка "Назад" в режиме добавления */}
          {mode === 'add' && (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isConnecting}
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.backButtonText}>← Назад</Text>
            </TouchableOpacity>
          )}

          <Image
            source={require('../../android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png')}
            style={styles.icon}
            accessible={false}
          />
          <Text accessibilityRole="header" style={styles.title}>
            {mode === 'add' ? 'Добавить сервер' : 'Animatrona Mobile'}
          </Text>

          {/* Кнопка сканирования QR-кода */}
          <TouchableOpacity
            accessibilityRole="button"
            disabled={isConnecting}
            style={styles.qrButton}
            onPress={() => setShowScanner(true)}
          >
            <ScanLine size={20} color="#9fedc4" />
            <Text style={styles.qrButtonText}>Сканировать QR-код</Text>
          </TouchableOpacity>

          {/* Переключатель типа сервера */}
          <View style={styles.typeSelector}>
            <TouchableOpacity
              style={[styles.typeButton, serverType === 'desktop' && styles.typeButtonActive]}
              accessibilityRole="radio"
              accessibilityState={{ checked: serverType === 'desktop', disabled: isConnecting }}
              disabled={isConnecting}
              onPress={() => {
                if (serverType !== 'desktop') {
                  setServerType('desktop')
                  setServerUrl('')
                  setApiKey('')
                }
              }}
            >
              <Text style={[styles.typeButtonText, serverType === 'desktop' && styles.typeButtonTextActive]}>
                Desktop
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeButton, serverType === 'tracker' && styles.typeButtonActive]}
              accessibilityRole="radio"
              accessibilityState={{ checked: serverType === 'tracker', disabled: isConnecting }}
              disabled={isConnecting}
              onPress={() => {
                if (serverType !== 'tracker') {
                  setServerType('tracker')
                  setServerUrl('')
                  setApiKey('')
                }
              }}
            >
              <Text style={[styles.typeButtonText, serverType === 'tracker' && styles.typeButtonTextActive]}>
                Tracker
              </Text>
            </TouchableOpacity>
          </View>

          {/* Имя сервера (опционально) */}
          <Text style={styles.label}>Название (необязательно)</Text>
          <TextInput
            onFocus={revealInput}
            accessibilityLabel="Название сервера"
            style={styles.input}
            placeholder={serverType === 'desktop' ? 'Мой компьютер' : 'Мой трекер'}
            placeholderTextColor="#b3bfce"
            value={serverName}
            onChangeText={setServerName}
            autoCapitalize="sentences"
            editable={!isConnecting}
          />

          {/* URL сервера */}
          <Text style={styles.label}>Адрес {serverType === 'desktop' ? 'Desktop' : 'Tracker'}</Text>
          <TextInput
            onFocus={revealInput}
            accessibilityLabel="Адрес сервера"
            style={styles.input}
            placeholder={serverType === 'desktop' ? '192.168.1.100:3100' : 'animatrona-tracker.letar.best'}
            placeholderTextColor="#b3bfce"
            value={serverUrl}
            onChangeText={(value) => {
              setServerUrl(value)
              if (apiKey) { setApiKey('') }
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            editable={!isConnecting}
          />

          {/* API Key для Tracker */}
          {serverType === 'tracker' && (
            <>
              <Text style={styles.label}>Ключ API</Text>
              <TextInput
                onFocus={revealInput}
                accessibilityLabel="Ключ API"
                style={styles.input}
                placeholder="Вставьте ключ из Tracker"
                returnKeyType="go"
                onSubmitEditing={handleConnect}
                placeholderTextColor="#b3bfce"
                value={apiKey}
                onChangeText={setApiKey}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
                editable={!isConnecting}
              />
            </>
          )}

          {/* Кнопка подключения */}
          <TouchableOpacity
            style={[styles.button, isConnecting && styles.buttonDisabled]}
            accessibilityRole="button"
            accessibilityState={{ busy: isConnecting, disabled: isConnecting }}
            onPress={handleConnect}
            disabled={isConnecting}
          >
            <Text style={styles.buttonText}>{isConnecting ? 'Подключение...' : 'Подключиться'}</Text>
          </TouchableOpacity>

          {/* Подсказка */}
          <View style={styles.hint}>
            <Text style={styles.hintText}>
              {serverType === 'desktop'
                ? 'Включите сервер в Desktop. Телефон и компьютер должны быть в одной сети.'
                : 'В профиле Tracker откройте «API-ключи» и создайте ключ для телефона.'}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* QR-сканер */}
      <QRScannerModal visible={showScanner} onClose={() => setShowScanner(false)} onScan={handleQRScan} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1117',
  },
  content: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButton: {
    alignSelf: 'flex-start',
    padding: 12,
    minWidth: 44,
    minHeight: 44,
  },
  backButtonText: {
    color: '#9fedc4',
    fontSize: 16,
  },
  icon: { width: 72, height: 72, marginBottom: 12 },
  label: { color: '#e4e9f2', fontSize: 15, width: '100%', maxWidth: 320, marginBottom: 6 },
  title: { textAlign: 'center', fontSize: 28, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 12 },
  qrButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#9fedc4',
    marginBottom: 16,
  },
  qrButtonText: {
    color: '#9fedc4',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  typeSelector: {
    flexDirection: 'row',
    backgroundColor: '#1A202C',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    width: '100%',
    maxWidth: 320,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 14,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  typeButtonActive: {
    backgroundColor: '#2D3748',
  },
  typeButtonText: {
    color: '#b3bfce',
    fontSize: 15,
    fontWeight: '600',
  },
  typeButtonTextActive: {
    color: '#FFFFFF',
  },
  input: {
    width: '100%',
    maxWidth: 320,
    minHeight: 54,
    backgroundColor: '#1A202C',
    borderRadius: 12,
    paddingHorizontal: 20,
    fontSize: 17,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#2D3748',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#9fedc4',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 220,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: '#91cbb0',
    opacity: 0.7,
  },
  buttonText: {
    color: '#102920',
    fontSize: 17,
    fontWeight: '600',
  },
  hint: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#1A202C',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2D3748',
  },
  hintText: {
    fontSize: 14,
    color: '#A0AEC0',
    textAlign: 'center',
    lineHeight: 20,
  },
})
