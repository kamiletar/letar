import { horizonInk as ink } from '@/theme/horizon/graphics'
import { useId } from 'react'
import type { PersonalityTypeCode } from '../_data/personality-types'

import type { Theme } from '../_lib/experience-topics'

// Знак роли и её пейзаж в одной системе координат. Текстовое имя всегда рядом.
const art: Partial<Record<PersonalityTypeCode | Theme, [sign: string, scene: string]>> = {
  feelings: [
    'M-21 -5Q-12 -24 0 -9Q12 -24 21 -5Q23 4 0 22Q-23 4 -21 -5M-14 0H-5L0 -6 6 7 9 0H16',
    'M0 86Q40 20 80 86T160 86M30 119L80 86L121 120',
  ],
  closeness: [
    'M-4 14A16 16 0 1 1 -4 -14 M4 -14A16 16 0 1 1 4 14M0 -9V9',
    'M10 120V88Q40 30 70 88Q100 30 130 88V120M70 88V119',
  ],
  protest: ['M-21 19V-14H16L4 -5 16 4H-21M-26 20H-15', 'M0 113L50 77L113 118M50 77V32H90L80 43 90 54H50'],
  candour: ['M-21 -14H21V10H0L-12 21V10H-21Z M-11 -2H11', 'M17 115L76 65 122 110 M4 79H152M20 92H134'],
  resonance: [
    'M0 -19V19M-8 -12Q-18 0 -8 12M8 -12Q18 0 8 12M-16 -19Q-30 0 -16 19M16 -19Q30 0 16 19',
    'M2 101Q23 66 44 101T86 101T128 101M2 84Q23 49 44 84T86 84T128 84',
  ],
  interests: [
    'M-5 -19A14 14 0 1 0 -4 -19ZM5 6L20 21M-12 -6H2M-5 -13V1',
    'M8 114L107 60L124 87L58 99M67 95L48 126M67 95L88 126',
  ],
  fairness: [
    'M0 -22V20M-12 20H12M-20 -11H20M-14 -11L-23 7H-5ZM14 -11L5 7H23Z',
    'M15 120L66 45L117 120M10 70H125M10 80H125',
  ],
  limits: ['M-20 -8V-20H-8M8 -20H20V-8M20 8V20H8M-8 20H-20V8M-10 0H10', 'M18 119V47H52V82M117 112V47H82V82M51 91H83'],
  body: ['M-19 -14H19V14H-19ZM-6 -7V7M6 -7V7', 'M0 118Q60 36 130 118M26 118Q60 65 104 118M66 44V65'],
  light: [
    'M0 -23 23 17H-23Z M0 -10 11 10H-11Z M0 -28V-24M-27 19L-23 17M27 19L23 17',
    'M15 118L65 42 113 117M33 92H97M52 62L65 83 79 63',
  ],
  dark: [
    'M0 23 23 -17H-23Z M0 10 11 -10H-11Z M0 28V24M-27 -19L-23 -17M27 -19L23 -17',
    'M4 63L64 114 124 63M0 50H128M18 77V50M41 97V50M65 113V50M89 93V50M112 73V50',
  ],
  focus: [
    'M-23 0H-9 M9 0H23 M0 -23V-9 M0 9V23 M-17 0A17 17 0 1 0 17 0A17 17 0 1 0 -17 0M-3 0H3',
    'M24 123L62 86 105 126M36 112 62 92 88 110M62 85V42L96 53 62 64',
  ],
  senses: [
    'M-22 0 Q0 -31 22 0Q0 31 -22 0ZM-8 0A8 8 0 1 0 8 0A8 8 0 1 0 -8 0',
    'M8 112Q56 50 122 111M24 112Q63 72 102 111M43 112Q63 94 82 112',
  ],
  rhythm: ['M-23 0C-23 -31 23 31 23 0S-23 31 -23 0Z', 'M9 119Q46 78 81 100T151 90 M12 88Q49 117 79 85T143 116'],
  energy: [
    'M-24 4H-15L-8 -15 1 18 10 -9 16 4H24',
    'M10 114H116 M29 107A30 30 0 0 1 89 107M17 107H104M59 67V55M28 76L19 67M90 76L99 67',
  ],
  interest: [
    'M0 22V-6M0 8Q-21 10 -21 -10Q-1 -10 0 8ZM0 -2Q1 -23 21 -23Q21 -2 0 -2Z',
    'M14 120Q58 89 107 119M67 109V62 M67 81Q34 80 35 49Q66 50 67 81ZM67 98Q99 96 101 70Q69 72 67 98Z',
  ],
  PAR: [
    'M0 -23 19 -15V-2Q19 13 0 24Q-19 13 -19 -2V-15Z M-11 0L-3 8 11 -8',
    'M35 128V66H29V51H39V58H48V51H58V58H67V51H77V66H71V114M49 87V75H57V87M38 69H69M83 121V92H109V107',
  ],
  SZD: [
    'M13 -19A23 23 0 1 0 20 12A21 21 0 0 1 13 -19ZM12 -11V3M5 -4H19',
    'M27 121V92L55 71 83 92V111M19 98L55 70 90 97M69 79V65H75V84M39 102H48V94H39ZM58 113V96H69V112M94 110V54M83 96L94 77 105 96M85 81L94 64 103 81',
  ],
  SZT: [
    'M-26 0Q0 -30 26 0Q0 30 -26 0ZM0 -9A9 9 0 1 1 -.1 -9ZM0 -17V-24M-18 -13L-23 -19M18 -13L23 -19',
    'M12 113L39 57 74 74 98 31 135 67 74 74 12 113M35 57H43M39 53V61M94 31H102M98 27V35M70 74H78M74 70V78',
  ],
  ANT: [
    'M5 -25L-19 4H-3L-8 25 20 -6H3Z',
    'M18 103L62 39 69 66 115 48 64 108M62 39L55 90 115 48M69 66L55 90 18 103M55 90Q83 97 85 119',
  ],
  BOR: [
    'M-2 -25C3 -10 -20 -8 -17 9A18 18 0 0 0 18 5Q19 -5 11 -12L9 -2Q8 -16 -2 -25ZM0 1Q-12 18 0 21Q12 18 0 1Z',
    'M6 117Q47 103 55 74Q62 45 96 63Q65 64 77 89Q83 103 115 102M24 120Q53 106 60 83M96 75Q90 82 100 88M34 62Q15 74 22 91',
  ],
  HIS: [
    'M0 -13A13 13 0 1 0 .1 -13ZM0 -25V-18M0 18V25M-25 0H-18M18 0H25M-18 -18L-13 -13M13 13L18 18M-18 18L-13 13M13 -13L18 -18',
    'M13 115A46 46 0 0 1 105 115M7 112A52 52 0 0 1 111 112M59 51V30M30 63L18 44M88 63L100 44M110 81L128 70',
  ],
  NAR: [
    'M-14 0H14L9 7H-9ZM-5 7L-2 24H2L5 7M-6 -4Q-16 -14 -3 -24Q-5 -17 5 -14L9 -19Q17 -9 6 -4',
    'M35 128L48 72H68L80 114M43 72H73L69 65H47ZM51 65V54H65V65M46 54L58 45 70 54ZM51 59L3 48M65 59L129 41M55 84V90M62 101V107',
  ],
  AVD: [
    'M-11 -7L-21 -21Q-7 -22 -4 -10H4Q7 -22 21 -21L11 -7 14 3 5 20H-5L-14 3ZM-8 1L-5 4M8 1L5 4M-3 13H3L0 16Z',
    'M19 120Q20 58 66 42Q108 57 110 111M34 124Q33 80 66 62Q98 81 96 116M49 118Q50 100 66 87Q82 99 82 115M66 42V23M57 31H75',
  ],
  DEP: [
    'M0 -24L6 -7 22 -2 7 5 0 23 -7 5 -22 -2 -6 -7ZM0 -7V5M-6 -1H6',
    'M8 111Q54 63 114 98M8 118Q54 70 114 105M32 101V124M87 97V118M60 90V48M45 48H75L60 35ZM49 48L52 65H68L71 48M53 64L60 52 67 64',
  ],
  OBC: [
    'M0 -20A20 20 0 1 0 .1 -20ZM0 -14V0L10 6M-5 -25H5M-15 0H-13M13 0H15M0 13V15',
    'M19 115V78L52 45 85 78V112M13 80L52 41 91 80M52 41V25M52 71A16 16 0 1 0 52.1 71M52 76V87L61 92M41 117V108H62V113',
  ],
}
export function roleArt(code: PersonalityTypeCode) {
  return art[code]
}

export function RoleIllustration({ code }: { code: PersonalityTypeCode | Theme }) {
  const id = useId()
  const paths = art[code]
  if (!paths) { return null }
  return (
    <svg aria-hidden="true" viewBox="0 0 320 152" className="role-landscape">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={ink.sky} />
          <stop offset=".54" stopColor={ink.muted} />
          <stop offset="1" stopColor={ink.star} />
        </linearGradient>
      </defs>
      <path fill={'url(#' + id + ')'} d="M0 0H320V152H0Z" />
      <path d="M0 70Q147 -5 320 50" stroke={ink.star} strokeWidth=".6" opacity=".6" fill="none" />
      <path fill={ink.ink} opacity=".48" d="M0 126 38 109 73 117 123 86 158 103 213 75 282 110 320 93V152H0Z" />
      <path fill={ink.sky} opacity=".72" d="M0 116L64 123 97 106 133 123 214 111 269 95 320 110V152H0Z" />
      <path d={paths[1]} stroke={ink.star} strokeWidth="1.7" strokeLinejoin="round" fill="none" />
      <path d="M0 126Q62 100 140 130T320 110V152H0Z" fill={ink.sky} />
      <g fill={ink.paper}>
        {[[22, 24], [132, 40], [99, 20], [289, 28], [156, 66], [164, 12], [271, 80], [109, 49], [311, 63]].map((
          [cx, cy],
          i,
        ) => <circle key={cx} cx={cx} cy={cy} r={i % 3 === 1 ? 1.6 : .8} />)}
      </g>
      <g transform="translate(222 62)" stroke={ink.star}>
        <circle r="43" opacity=".45" fill="none" strokeDasharray="1 4" />
        <circle r="37" fill={ink.sky} fillOpacity=".82" />
        <path data-emblem="" d={paths[0]} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
