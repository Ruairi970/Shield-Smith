import { decode } from './texture.mjs'
self.onmessage = ({ data: { buf, file, id, thumb } }) => {
  try {
    const img = decode(buf, file, thumb)
    postMessage({ id, img }, [img.data.buffer])
  } catch {
    postMessage({ id })
  }
}
