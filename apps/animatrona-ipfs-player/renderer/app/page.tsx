'use client'

import { Box, Button, Container, Heading, HStack, IconButton, Input, Separator, Text, VStack } from '@chakra-ui/react'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { LuPlay, LuTrash2 } from 'react-icons/lu'

import { EpisodePlayer } from './_components/EpisodePlayer'

interface TrackerRow {
  id: string
  name: string
  url: string
  description: string | null
}

interface OpenedReleaseEpisode {
  number: number
  season?: number
  name?: string
  manifestCid: string
}

interface OpenedRelease {
  directoryCid: string
  name: string
  episodes: OpenedReleaseEpisode[]
  releaseKey: string
}

export default function HomePage() {
  const [trackers, setTrackers] = useState<TrackerRow[]>([])
  const [trackerName, setTrackerName] = useState('')
  const [trackerUrl, setTrackerUrl] = useState('')
  const [cidInput, setCidInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [trackerError, setTrackerError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [opening, setOpening] = useState(false)
  const [openedRelease, setOpenedRelease] = useState<OpenedRelease | null>(null)
  const [selectedEpisodeIndex, setSelectedEpisodeIndex] = useState<number | null>(null)

  const reloadTrackers = () => {
    window.electronAPI.tracker.list().then(setTrackers).catch(() =>
      setTrackerError('Не удалось загрузить список трекеров. Перезапустите плеер.')
    )
  }

  useEffect(() => {
    reloadTrackers()
  }, [])

  const handleAddTracker = async () => {
    if (saving) { return }
    setTrackerError('')
    if (!trackerName.trim() || !/^https?:\/\//i.test(trackerUrl.trim()) || !URL.canParse(trackerUrl.trim())) {
      setTrackerError('Укажите название и полный адрес трекера, например https://example.org.')
      return
    }
    setSaving(true)
    try {
      await window.electronAPI.tracker.add({ name: trackerName.trim(), url: trackerUrl.trim() })
      setTrackerName('')
      setTrackerUrl('')
      reloadTrackers()
    } catch {
      setTrackerError('Не удалось добавить трекер. Проверьте адрес и список сохранённых трекеров.')
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveTracker = async (id: string) => {
    if (saving) { return }
    setTrackerError('')
    setSaving(true)
    try {
      await window.electronAPI.tracker.remove(id)
      setConfirmId(null)
      reloadTrackers()
    } catch {
      setTrackerError('Не удалось удалить трекер. Повторите попытку.')
    } finally {
      setSaving(false)
    }
  }

  const handleOpenByCid = async () => {
    const directoryCid = cidInput.trim()
    if (opening) { return }
    if (!directoryCid) {
      setError('Вставьте CID папки с сериями.')
      return
    }
    setError(null)
    setOpening(true)
    setOpenedRelease(null)
    try {
      const { manifest, episodes, releaseKey } = await window.electronAPI.manifest.openByCid(directoryCid)
      const sortedEpisodes = [...episodes].sort((a, b) => a.number - b.number)
      setOpenedRelease({ directoryCid, name: manifest.name, episodes: sortedEpisodes, releaseKey })
      void window.electronAPI.recentRelease.open({
        directoryCid,
        name: manifest.name,
        posterCid: manifest.posterCid ?? null,
        episodesCount: episodes.length,
      }).catch(() => setError('Серии доступны, но сохранить раздачу в истории не удалось.'))
    } catch {
      setError('Не удалось открыть раздачу. Проверьте CID папки и подключение к IPFS, затем повторите попытку.')
    } finally {
      setOpening(false)
    }
  }

  if (openedRelease && selectedEpisodeIndex !== null) {
    const episode = openedRelease.episodes[selectedEpisodeIndex]
    return (
      <EpisodePlayer
        key={episode.manifestCid}
        manifestCid={episode.manifestCid}
        releaseKey={openedRelease.releaseKey}
        episodeNumber={episode.number}
        episodeLabel={`${openedRelease.name} — эп. ${episode.number}${episode.name ? ` «${episode.name}»` : ''}`}
        onClose={() => setSelectedEpisodeIndex(null)}
        hasPrev={selectedEpisodeIndex > 0}
        hasNext={selectedEpisodeIndex < openedRelease.episodes.length - 1}
        onPrev={() => setSelectedEpisodeIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
        onNext={() => setSelectedEpisodeIndex((i) => i !== null && i < openedRelease.episodes.length - 1 ? i + 1 : i)}
      />
    )
  }

  return (
    <Container maxW="container.md" py={12}>
      <VStack gap={8} align="stretch">
        <Box>
          <HStack gap={3}>
            <Image src="/paws.svg" width={44} height={44} alt="" unoptimized />
            <Heading asChild size="xl">
              <h1>Animatrona IPFS Player</h1>
            </Heading>
          </HStack>
          <Text color="fg.muted" mt={1}>
            Вставьте идентификатор папки с раздачей в IPFS. Для просмотра нужен интернет. Добавлять трекер
            необязательно.
          </Text>
        </Box>

        <Box>
          <Heading size="md" mb={3}>
            <label htmlFor="cid">CID папки с сериями</label>
          </Heading>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void handleOpenByCid()
            }}
          >
            <HStack wrap="wrap">
              <Input
                id="cid"
                flex="1 1 14rem"
                required
                readOnly={opening}
                placeholder="Вставьте CID"
                value={cidInput}
                onChange={(e) => setCidInput(e.target.value)}
              />
              <Button type="submit" loading={opening} loadingText="Открываем…">
                Открыть
              </Button>
            </HStack>
          </form>
          {error && <Text role="alert" mt={2} color="fg.error">{error}</Text>}
          {opening && (
            <Text role="status" color="fg.muted" fontSize="sm" mt={2}>
              Подключаемся к IPFS и загружаем список серий. При первом запуске это может занять несколько минут.
            </Text>
          )}
          {openedRelease && (
            <Box overflowWrap="anywhere" mt={3} borderWidth="1px" borderRadius="md" p={3}>
              <Text fontWeight="medium">{openedRelease.name}</Text>
              <Text fontSize="sm" color="fg.muted" mb={3}>
                {openedRelease.episodes.length ? 'Серий ' + openedRelease.episodes.length : 'В раздаче нет серий'} ·
                {' '}
                {openedRelease.directoryCid}
              </Text>
              <VStack align="stretch" gap={1} maxH="240px" overflowY="auto">
                {openedRelease.episodes.map((episode, index) => (
                  <Button
                    key={episode.manifestCid}
                    variant="ghost"
                    justifyContent="space-between"
                    textAlign="left"
                    whiteSpace="normal"
                    minH="44px"
                    h="auto"
                    py={2}
                    onClick={() => setSelectedEpisodeIndex(index)}
                  >
                    <Text asChild fontSize="sm">
                      <span>
                        Эп. {episode.number}
                        {episode.name ? ` — ${episode.name}` : ''}
                      </span>
                    </Text>
                    <LuPlay aria-hidden />
                  </Button>
                ))}
              </VStack>
            </Box>
          )}
        </Box>

        <Separator />

        <Box>
          <Heading size="md" mb={3}>
            Трекеры
          </Heading>
          <VStack align="stretch" gap={2} mb={4}>
            {trackers.length === 0 && <Text color="fg.muted">Сохранённых трекеров пока нет.</Text>}
            {trackers.map((tracker) => (
              <HStack
                key={tracker.id}
                wrap="wrap"
                overflowWrap="anywhere"
                justify="space-between"
                borderWidth="1px"
                borderRadius="md"
                p={3}
              >
                <Box>
                  <Text fontWeight="medium">{tracker.name}</Text>
                  <Text fontSize="sm" color="fg.muted">
                    {tracker.url}
                  </Text>
                </Box>
                {confirmId === tracker.id
                  ? (
                    <HStack wrap="wrap">
                      <Text>Удалить «{tracker.name}»?</Text>
                      <Button colorPalette="red" onClick={() => void handleRemoveTracker(tracker.id)} loading={saving}>
                        Удалить
                      </Button>
                      <Button disabled={saving} onClick={() => setConfirmId(null)}>Отмена</Button>
                    </HStack>
                  )
                  : (
                    <IconButton
                      aria-label={'Удалить трекер ' + tracker.name}
                      variant="ghost"
                      disabled={saving}
                      onClick={() => setConfirmId(tracker.id)}
                    >
                      <LuTrash2 />
                    </IconButton>
                  )}
              </HStack>
            ))}
          </VStack>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void handleAddTracker()
            }}
          >
            <HStack align="end" wrap="wrap">
              <Box flex="1 1 10rem">
                <label htmlFor="tracker-name">Название</label>
                <Input
                  id="tracker-name"
                  required
                  readOnly={saving}
                  value={trackerName}
                  onChange={(e) => setTrackerName(e.target.value)}
                />
              </Box>
              <Box flex="2 1 15rem">
                <label htmlFor="tracker-url">Адрес трекера</label>
                <Input
                  id="tracker-url"
                  type="url"
                  required
                  readOnly={saving}
                  placeholder="https://example.org"
                  value={trackerUrl}
                  onChange={(e) => setTrackerUrl(e.target.value)}
                />
              </Box>
              <Button type="submit" disabled={saving}>Добавить</Button>
            </HStack>
            {trackerError && <Text role="alert" color="fg.error" mt={2}>{trackerError}</Text>}
          </form>
        </Box>
      </VStack>
    </Container>
  )
}
