import { useEffect, useRef } from 'react'

// Toca os arquivos de áudio reais (public/sounds/*.mp3) em loop, via Web Audio.
// Se algum arquivo faltar/der erro, cai num ruído sintetizado como fallback.

const SOUND_FILES = {
  branco: 'sounds/branco.mp3',
  cinza: 'sounds/cinza.mp3',
  marrom: 'sounds/marrom.mp3',
  chuva: 'sounds/chuva.mp3',
}
const SYNTH_MAP = { branco: 'white', cinza: 'pink', marrom: 'brown', chuva: 'rain' }

// cache dos buffers já decodificados (reaproveitado entre montagens)
const bufferCache = {}

// ---- fallback sintetizado (só usado se o .mp3 não carregar) ----
function fillBuffer(buffer, type) {
  const data = buffer.getChannelData(0)
  const n = data.length
  if (type === 'white') {
    for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1
  } else if (type === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + w * 0.0555179
      b1 = 0.99332 * b1 + w * 0.0750759
      b2 = 0.969 * b2 + w * 0.153852
      b3 = 0.8665 * b3 + w * 0.3104856
      b4 = 0.55 * b4 + w * 0.5329522
      b5 = -0.7616 * b5 - w * 0.016898
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
      b6 = w * 0.115926
    }
  } else if (type === 'rain') {
    let last = 0
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1
      last = 0.55 * last + 0.45 * w
      let v = last * 0.6
      if (Math.random() < 0.0007) v += (Math.random() * 2 - 1) * 0.85
      data[i] = v
    }
  } else { // brown
    let last = 0
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1
      last = (last + 0.02 * w) * 0.96
      data[i] = last * 3.5
    }
  }
}

async function getBuffer(ctx, soundId) {
  if (bufferCache[soundId]) return bufferCache[soundId]
  const file = SOUND_FILES[soundId]
  if (file) {
    try {
      const url = (import.meta.env.BASE_URL || '/') + file
      const resp = await fetch(url)
      if (resp.ok) {
        const arr = await resp.arrayBuffer()
        const audioBuf = await ctx.decodeAudioData(arr)
        const res = { buffer: audioBuf, scale: 1 }
        bufferCache[soundId] = res
        return res
      }
    } catch { /* cai no fallback abaixo */ }
  }
  // fallback: 3s de ruído sintetizado em loop
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 3), ctx.sampleRate)
  fillBuffer(buf, SYNTH_MAP[soundId] || 'white')
  const res = { buffer: buf, scale: 0.4 }
  bufferCache[soundId] = res
  return res
}

function clampVol(v) { return Math.max(0, Math.min(1, (v ?? 60) / 100)) }

export function useAmbientNoise(soundId, active, volume) {
  const ctxRef = useRef(null)
  const srcRef = useRef(null)
  const gainRef = useRef(null)
  const scaleRef = useRef(1)   // 1 p/ arquivo real, 0.4 p/ síntese
  const tokenRef = useRef(0)   // evita corrida ao trocar de som rapidamente

  useEffect(() => {
    if (!active || !soundId) { stopSource(); return }
    const myToken = ++tokenRef.current
    let cancelled = false

    async function play() {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext
        if (!Ctx) return
        if (!ctxRef.current) ctxRef.current = new Ctx()
        const ctx = ctxRef.current
        if (ctx.state === 'suspended') await ctx.resume()

        const { buffer, scale } = await getBuffer(ctx, soundId)
        if (cancelled || myToken !== tokenRef.current) return

        stopSource()
        const src = ctx.createBufferSource()
        src.buffer = buffer
        src.loop = true
        const gain = ctx.createGain()
        scaleRef.current = scale
        gain.gain.value = clampVol(volume) * scale
        src.connect(gain).connect(ctx.destination)
        src.start()
        srcRef.current = src
        gainRef.current = gain
      } catch (e) {
        console.warn('Áudio ambiente indisponível:', e)
      }
    }
    play()
    return () => { cancelled = true; stopSource() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundId, active])

  // volume em tempo real
  useEffect(() => {
    if (gainRef.current) gainRef.current.gain.value = clampVol(volume) * scaleRef.current
  }, [volume])

  function stopSource() {
    try { srcRef.current?.stop() } catch {}
    srcRef.current = null
  }

  useEffect(() => () => { stopSource(); try { ctxRef.current?.close() } catch {} }, [])
}
