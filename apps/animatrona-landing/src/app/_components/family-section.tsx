import { Box, Container, Heading, Link, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import Image from 'next/image'

const products = [
  { id: 'desktop', name: 'Desktop', description: 'Соберите библиотеку на компьютере', href: '#downloads' },
  { id: 'player', name: 'Player', description: 'Откройте папку с сериями и субтитрами', href: '/player' },
  { id: 'mobile', name: 'Mobile', description: 'Смотрите на телефоне серии с компьютера' },
  { id: 'tv', name: 'TV', description: 'Выбирайте серии пультом на Android TV' },
  {
    id: 'tracker',
    name: 'Tracker',
    description: 'Ведите список просмотренного',
    href: 'https://animatrona-tracker.letar.best',
  },
  { id: 'ipfs-player', name: 'IPFS Player', description: 'Запустите видео по коду CID' },
]

/** Значок и название ведут на страницу приложения, если она уже есть. */
export function FamilySection() {
  return (
    <Box asChild bg="gray.900/50" py={{ base: 10, md: 16 }} scrollMarginTop="72px">
      <section id="family" aria-labelledby="family-heading">
        <Container maxW="container.xl">
          <Heading asChild textAlign="center" size={{ base: '2xl', md: '3xl' }} mb={{ base: 8, md: 10 }}>
            <h2 id="family-heading">Семейство Animatrona</h2>
          </Heading>
          <SimpleGrid columns={{ base: 2, sm: 3, lg: 6 }} gapX={{ base: 4, lg: 6 }} gapY={8} asChild>
            <ul style={{ listStyle: 'none' }}>
              {products.map(({ id, name, description, href }) => {
                const label = (
                  <>
                    <Image src={`/icons/${id}.svg`} alt="" width={88} height={88} unoptimized />
                    <span>{name}</span>
                  </>
                )
                return (
                  <VStack key={id} textAlign="center" gap={2} asChild>
                    <li>
                      <VStack gap={4} fontWeight="semibold" fontSize="lg" asChild={Boolean(href)}>
                        {href
                          ? (
                            <Link href={href} color="purple.200" textDecoration="underline" textUnderlineOffset="4px">
                              {label}
                            </Link>
                          )
                          : label}
                      </VStack>
                      <Text color="gray.300" fontSize="sm" maxW="20ch" textWrap="balance">{description}</Text>
                    </li>
                  </VStack>
                )
              })}
            </ul>
          </SimpleGrid>
        </Container>
      </section>
    </Box>
  )
}
