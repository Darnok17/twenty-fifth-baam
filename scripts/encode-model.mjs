// Prepares public-artifact/ for the Claude artifact preview build only:
// a base64 text copy of the model (the artifact host can't serve .glb) and the favicon.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
mkdirSync('public-artifact', { recursive: true })
writeFileSync('public-artifact/baam.b64.txt', readFileSync('src/assets/baam.glb').toString('base64'))
copyFileSync('public/favicon.svg', 'public-artifact/favicon.svg')
console.log('prepared public-artifact/')
