import assert from 'node:assert/strict'
import test from 'node:test'
import { imageType, instagramHandle, slugify, videoEmbed, waLink, waNumber } from '../src/util.ts'

test('WhatsApp numbers', () => {
  assert.equal(waNumber('+91 98765-43210'), '919876543210')
  assert.equal(waNumber('098765 43210'), '919876543210')
  assert.equal(waLink('', 'hi'), '')
  assert.equal(waLink('9876543210', 'a & b'), 'https://wa.me/919876543210?text=a%20%26%20b')
})
test('video links', () => {
  const yt = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  for (const u of ['https://youtu.be/dQw4w9WgXcQ?t=3', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&x=1', 'https://m.youtube.com/shorts/dQw4w9WgXcQ']) assert.equal(videoEmbed(u), yt)
  assert.equal(videoEmbed('https://vimeo.com/123456789/abc123'), 'https://player.vimeo.com/video/123456789?h=abc123')
  for (const u of ['javascript:alert(1)', 'https://evil.com/watch?v=dQw4w9WgXcQ', 'nope', 'https://youtube.com/watch?v="><script>']) assert.equal(videoEmbed(u), null)
})
test('instagram names', () => {
  assert.equal(instagramHandle('https://www.instagram.com/some.name/?hl=en'), 'some.name')
  assert.equal(instagramHandle('@some_name'), 'some_name')
  assert.equal(instagramHandle('"><b>'), '')
})
test('image bytes decide the type', () => {
  assert.equal(imageType(new Uint8Array([0xff, 0xd8, 0xff, 0])), 'jpg')
  assert.equal(imageType(new TextEncoder().encode('RIFF1234WEBPxx')), 'webp')
  assert.equal(imageType(new TextEncoder().encode('<svg onload=x>')), null)
})
test('slugs', () => { assert.equal(slugify('Ganesh Puja!'), 'ganesh-puja'); assert.equal(slugify('हल्दी'), '') })
