import raw from './baam.json'
import type { BaamContent } from './types'

// JSON imports infer `number[]` for episode ranges; the shape is checked by scripts/check-content.mjs.
export const baam = raw as BaamContent
