import {createCanvas,ImageData} from '@napi-rs/canvas'
import {readFileSync,writeFileSync} from 'node:fs'
const c=createCanvas(1152,960)
c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(readFileSync('output/burst.rgba')),1152,960),0,0)
writeFileSync('assets/burst.webp', c.toBuffer('image/webp',85))
