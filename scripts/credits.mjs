import fs from 'node:fs'
const entries = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/inter',
  '@fontsource/source-serif-4',
  '@fontsource/cinzel',
  'dds-ktx-parser',
  'yauzl',
  'pend',
]
let notices = 'ShieldSmith third-party licences\n\n'
for (const name of entries)
  notices += name + '\n\n' + fs.readFileSync('node_modules/' + name + '/LICENSE', 'utf8') + '\n\n'
notices += fs.readFileSync('node_modules/dds-ktx-parser/THIRD-PARTY-NOTICES.md', 'utf8')
fs.writeFileSync('docs/Third-party-licences.txt', notices)
