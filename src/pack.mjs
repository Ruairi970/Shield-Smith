import { zipSync, strToU8 } from 'fflate'
import { checkIcon, dds } from './icons.mjs'
export async function modArchive(images, version, pixels) {
  if (!images.size || !/^1\.\d{1,3}\.(?:\*|\d{1,3}(?:\.\d{1,3})?)$/.test(version))
    throw Error('Enter your CK3 version, such as 1.20.1.2.')
  const textures = {},
    colored = {},
    entries = []
  for (const l of images.values()) {
    checkIcon(l)
    if (!l.icon.png) throw Error('Texture required')
    const file = dds(await pixels(l))
    if (l.kind === 'colored') {
      colored[l.file] = file
      entries.push(l.file + ' = { colors = ' + l.colors.length + ' category = manmade }')
    } else textures[l.file] = file
  }
  const digest = await crypto.subtle.digest(
    'SHA-256',
    strToU8([...Object.keys(textures), ...Object.keys(colored)].sort().join('|')),
  )
  const id = Array.from(new Uint8Array(digest, 0, 5), (x) => x.toString(16).padStart(2, '0')).join('')
  const folder = 'shieldsmith_' + id,
    name = 'ShieldSmith Icons ' + id
  const descriptor = '\uFEFFname="' + name + '"\nversion="1.0"\nsupported_version="' + version + '"\n'
  const graphics = {}
  if (entries.length) {
    colored[folder + '.txt'] = strToU8('\uFEFF' + entries.join('\n') + '\n')
    graphics.colored_emblems = colored
  }
  if (Object.keys(textures).length) graphics.textured_emblems = textures
  const bytes = zipSync({
    [folder + '.mod']: strToU8(descriptor + 'path="mod/' + folder + '"\n'),
    [folder]: { 'descriptor.mod': strToU8(descriptor), gfx: { coat_of_arms: graphics } },
  })
  return { filename: folder + '.zip', name, bytes }
}
