/**
 * TVConnectScreen — экран подключения к серверу
 *
 * На TV нет камеры для QR-кода, поэтому вводим URL вручную
 * с помощью D-Pad навигации по экранной клавиатуре
 */

import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import React, { useCallback, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native'

import type { TVStackParamList } from '@/navigation/TVNavigator'
import { useConnectionStore } from '@/store/connection'
import { focusableStyle } from '@/utils/tvStyles'
import { normalizeServerUrl } from '@letar/animatrona-shared'

type Props = NativeStackScreenProps<TVStackParamList, 'Connect'>

/** Экран подключения */
export function TVConnectScreen({ navigation }: Props): React.JSX.Element {
  const { connection, setConnection, checkConnection, connectionStatus } = useConnectionStore()

  const [serverUrl, setServerUrl] = useState(connection?.serverUrl || '')
  const [isConnecting, setIsConnecting] = useState(false)
  const [inputFocused, setInputFocused] = useState(false)
  const [notice, setNotice] = useState('')
  const inputRef = useRef<TextInputInstance>(null)

  /** Попытка подключения */
  const handleConnect = useCallback(async () => {
    if (isConnecting || connectionStatus === 'checking') { return }
    if (!serverUrl.trim()) {
      setNotice('Укажите адрес сервера на компьютере.')
      inputRef.current?.focus()
      return
    }
    setNotice('')
    setIsConnecting(true)
    try {
      const url = normalizeServerUrl(serverUrl.trim())
      setConnection({ serverUrl: url })
      if (await checkConnection()) { navigation.replace('Home') }
      else { setNotice('Проверьте адрес и убедитесь, что сервер Desktop включён.') }
    } catch {
      setNotice('Не удалось подключиться. Проверьте адрес и сеть.')
    } finally {
      setIsConnecting(false)
    }
  }, [isConnecting, connectionStatus, serverUrl, setConnection, checkConnection, navigation])

  const isLoading = isConnecting || connectionStatus === 'checking'

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* Заголовок */}
      <View style={styles.brand}>
        <Image
          accessible={false}
          style={{ width: 54, height: 54 }}
          source={require('../../android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png')}
        />
        <Text accessibilityRole="header" style={styles.title}>Animatrona TV</Text>
      </View>
      <Text style={styles.subtitle}>Подключение к Desktop</Text>

      {/* Инструкция */}
      <Text style={styles.instruction}>
        Включите сервер в Desktop и введите его адрес. Компьютер и телевизор должны быть в одной сети.
      </Text>

      {/* Поле ввода URL */}
      <View style={styles.inputContainer}>
        <TextInput
          ref={inputRef}
          style={[styles.input, inputFocused && styles.inputFocused]}
          value={serverUrl}
          accessibilityLabel="Адрес сервера Desktop"
          returnKeyType="go"
          onChangeText={(value) => {
            setServerUrl(value)
            setNotice('')
          }}
          placeholder="Например, 192.168.1.10:3100"
          placeholderTextColor="#b6bdcc"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          editable={!isLoading}
          onFocus={() => setInputFocused(true)}
          onBlur={() => setInputFocused(false)}
          onSubmitEditing={handleConnect}
        />
      </View>

      {/* Кнопка подключения */}
      <Pressable
        style={focusableStyle([styles.button], styles.buttonFocused, [isLoading && styles.buttonDisabled])}
        accessibilityRole="button"
        accessibilityLabel={isLoading ? 'Подключение' : 'Подключиться'}
        accessibilityState={{ busy: isLoading, disabled: isLoading }}
        onPress={handleConnect}
        disabled={isLoading}
      >
        {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Подключиться</Text>}
      </Pressable>

      {/* Ошибка */}
      {!!notice && (
        <View style={styles.errorContainer}>
          <Text accessibilityLiveRegion="polite" style={styles.errorText}>{notice}</Text>
        </View>
      )}

      {/* Подсказка */}
      <Text style={styles.hint}>Выберите «Подключиться» и нажмите OK на пульте</Text>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0a0a0a',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  brand: { flexDirection: 'row', gap: 16, alignItems: 'center', marginBottom: 8 },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 0,
  },
  subtitle: {
    fontSize: 24,
    color: '#ffaab3',
    marginBottom: 16,
  },
  instruction: {
    maxWidth: 650,
    fontSize: 19,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: 16,
  },
  inputContainer: {
    width: '100%',
    maxWidth: 600,
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 4,
    borderColor: '#333',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 24,
    color: '#fff',
  },
  inputFocused: {
    borderColor: '#ffaab3',
    backgroundColor: '#222',
  },
  button: {
    backgroundColor: '#8a3456',
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 4,
    borderColor: 'transparent',
    minWidth: 200,
    alignItems: 'center',
  },
  buttonFocused: {
    borderColor: '#fff',
    backgroundColor: '#b53258',
    transform: [{ scale: 1.08 }],
    elevation: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  errorContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 12,
  },
  errorText: {
    fontSize: 16,
    color: '#ffb8bf',
    textAlign: 'center',
  },
  hint: {
    marginTop: 12,
    textAlign: 'center',
    fontSize: 16,
    color: '#c4bccc',
  },
})
