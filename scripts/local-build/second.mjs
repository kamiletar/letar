export const dbTools =
  '@better-auth/oauth-provider @better-auth/utils @dnd-kit/modifiers @prisma/adapter-pg @prisma/client @react-pdf/renderer @serwist/next @simplewebauthn/browser @simplewebauthn/server @tanstack/react-devtools @tanstack/react-form-devtools @tanstack/react-query-devtools @tanstack/react-query-persist-client @zenstackhq/cli @zenstackhq/language @zenstackhq/orm @zenstackhq/plugin-policy @zenstackhq/schema @zenstackhq/sdk @zenstackhq/tanstack-query @zenstackhq/zod bcryptjs better-auth canvas-confetti cron-parser dotenv fflate fontkit geoip-lite imapflow ioredis jose kysely leaflet nodemailer pg pg-boss playwright prisma qrcode qrcode.react react-leaflet recharts serwist solid-js subset-font to-words vitest web-push webpack server-only @types/pg @types/nodemailer @types/leaflet @types/web-push @types/geoip-lite @types/fontkit @types/qrcode @types/canvas-confetti @prisma/client-runtime-utils @types/punycode'
    .split(' ')
export const dbLibs =
  'admin-ui analytics api-server auth cdek chakra-provider consent demo-protection email email-auth env-load file-scan format-utils forms forms-core forms-react glitchtip hooks idempotency-key image-upload infra-config jobs media-client number-words pg-url pin-auth query-provider seed-utils seo slug-resolver sse theme-check ui undo-toast upload-validation zenstack-form-plugin zenstack-fragments i18n-proxy eager-jsx-check redis-client forms-query'
export function isSchemaInput(path) {
  return ['schema.zmodel', 'schema', 'models', 'prisma.config.ts', 'schema.ts'].includes(path)
}
export function checkCertificates(pem) {
  if (!/^(\s*-----BEGIN CERTIFICATE-----[a-zA-Z0-9+/=\s]+-----END CERTIFICATE-----)+$/.test(pem)) {
    throw Error('Ожидался набор сертификатов CA')
  }
}
export function codeDirectory(path, entries) {
  if (path === 'apps/dsperevod/src/app/api/uploads') {
    return entries.length === 1 && entries[0].isFile() && entries[0].name === 'route.ts'
  }
  return path === 'apps/mugcup/src/lib/uploads' && entries.length > 0
    && entries.every((x) => x.isFile() && x.name.endsWith('.ts'))
}
