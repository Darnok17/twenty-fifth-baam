import { setState } from './store'

/*
 * Downloads the model bytes and reports progress to the store.
 * This file deliberately does NOT import three.js: it runs as soon as the page opens,
 * in parallel with the (much bigger) 3D code chunk, which is loaded lazily.
 */
const cache = new Map<string, Promise<ArrayBuffer>>()

export function fetchModel(url: string) {
  if (!cache.has(url)) cache.set(url, download(url))
  return cache.get(url)!
}

async function download(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Model request failed: ${res.status}`)

  const total = Number(res.headers.get('content-length')) || 0
  let bytes: Uint8Array

  if (res.body) {
    // Read the response in chunks so we can show real progress
    const reader = res.body.getReader()
    const chunks: Uint8Array[] = []
    let received = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      received += value.length
      setState({ progress: total ? Math.min(received / total, 1) : -1 })
    }
    bytes = new Uint8Array(received)
    let offset = 0
    for (const c of chunks) {
      bytes.set(c, offset)
      offset += c.length
    }
  } else {
    bytes = new Uint8Array(await res.arrayBuffer())
  }
  setState({ progress: 1 })

  // The artifact-preview build ships the model as base64 text; decode it back to binary
  if (url.endsWith('.b64.txt')) {
    const bin = atob(new TextDecoder().decode(bytes).trim())
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out.buffer
  }
  return bytes.buffer as ArrayBuffer
}
