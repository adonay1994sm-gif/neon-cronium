/** Original rendered combat foley on the existing Web Audio graph.
 *
 * No AudioContext, RAF, timer, auto-play or permanent oscillator is created.
 * The current game event owner calls play once; policy suppresses duplicates,
 * prioritises damage and heavy machinery, and immediately stops paused audio.
 */
export const COMBAT_SFX_VERSION = 3;
export const COMBAT_SFX_SRC = 'assets/combat_sfx_atlas_v3.m4a';
export const COMBAT_SFX_DURATION = 16.35;
export const COMBAT_SFX_VOICE_LIMIT = 8;
export const COMBAT_SFX_GAIN_BUDGET = .95;

const cue = (offsets, duration, gain, priority, cooldown, polyphony) => Object.freeze({
  variants: Object.freeze(offsets.map(offset => Object.freeze({offset, duration}))),
  gain, priority, cooldown, polyphony
});

// Banco v3 (02/11/2026): efectos CC0 elegidos por el propietario. Segundos
// exactos del maestro de 48 kHz con 120 ms de silencio entre sonidos; salen de
// scripts/build-combat-sfx-v3.py y assets/combat_sfx_atlas_v3.json los repite.
export const COMBAT_SFX_CUES = Object.freeze({
  'phaser': cue([0.0], 0.3, 0.15, 1, 0.045, 3),
  'missile-launch': cue([0.42], 0.6, 0.31, 5, 0.25, 2),
  'impact-metal': cue([1.14], 0.4, 0.2, 3, 0.04, 3),
  'impact-plasma': cue([1.66], 0.45, 0.22, 3, 0.04, 3),
  'hull-hit': cue([2.23], 0.7, 0.29, 6, 0.12, 2),
  'enemy-break': cue([3.05], 1.6, 0.31, 5, 0.1, 2),
  'atlas-charge': cue([4.77], 0.95, 0.26, 7, 0.3, 1),
  'atlas-collapse': cue([5.84], 3.6, 0.4, 9, 1, 1),
  'enemy-phaser': cue([9.56], 0.25, 0.17, 2, 0.055, 3),
  'enemy-heavy': cue([9.93], 0.6, 0.26, 5, 0.16, 2),
  'boss-laser': cue([10.65], 2.6, 0.32, 8, 1, 1),
  // Sonido propio por cosa (propietario, 17/11/2026): Gemelo, Abanico, Aguja,
  // escudo de la Égida, roca y restos (balas, minas, bombas y chatarra derribadas).
  'phaser-twin': cue([13.37], 0.26, 0.15, 1, 0.045, 3),
  'phaser-scatter': cue([13.75], 0.32, 0.16, 1, 0.06, 3),
  'phaser-needle': cue([14.19], 0.24, 0.14, 1, 0.045, 3),
  'shield-hit': cue([14.55], 0.36, 0.21, 3, 0.05, 3),
  'rock-break': cue([15.03], 0.9, 0.3, 4, 0.08, 2),
  'debris-break': cue([16.05], 0.3, 0.2, 2, 0.05, 3)
});

// El banco de interfaz (ui-sfx.js) reutiliza este reproductor con su propio atlas.
const COMBAT_BANK = Object.freeze({version: COMBAT_SFX_VERSION, src: COMBAT_SFX_SRC, duration: COMBAT_SFX_DURATION,
  cues: COMBAT_SFX_CUES, voiceLimit: COMBAT_SFX_VOICE_LIMIT, gainBudget: COMBAT_SFX_GAIN_BUDGET});

const disconnect = node => { try { node?.disconnect(); } catch { /* ended node */ } };
const clamp = (value, low, high) => Math.max(low, Math.min(high, Number(value) || 0));

export function createCombatSfx({context, output, fetchAsset = (...args) => fetch(...args), bank = COMBAT_BANK} = {}) {
  if (!context?.createBufferSource || !context?.decodeAudioData || !context?.createGain || !output) return null;
  const bus = context.createGain();
  bus.gain.value = 1; bus.connect(output);
  const active = new Set(), lastPlayed = new Map(), variants = new Map(), recentIds = new Set(), playedByCue = new Map();
  let buffer = null, loading = null, disposed = false, paused = true, enabled = true;
  let generation = 0, volume = 1, played = 0, dropped = 0, stolen = 0, failed = false, lastError = '';

  function release(record) {
    if (!active.delete(record)) return;
    record.source.onended = null;
    disconnect(record.source); disconnect(record.gain); disconnect(record.pan);
  }

  function stop(record) {
    // onended may be delayed until the audio rendering thread next runs.
    try { record.source.stop(context.currentTime); } catch { /* already ended */ }
    release(record);
  }

  function stopAll() { for (const record of [...active]) stop(record); }

  function prune() {
    for (const record of [...active]) if (record.end <= context.currentTime) release(record);
  }

  function remember(id) {
    if (id === null) return;
    recentIds.add(id);
    while (recentIds.size > 256) recentIds.delete(recentIds.values().next().value);
  }

  function load() {
    if (disposed) return Promise.resolve(false);
    if (buffer) return Promise.resolve(true);
    if (loading) return loading;
    const attempt = ++generation;
    failed = false;
    loading = (async () => {
      // Also defer synchronous fetch mocks/errors: loading must be assigned
      // before its own cleanup, and a failed explicit retry must remain usable.
      await Promise.resolve();
      try {
        if (disposed || generation !== attempt) return false;
        const response = await fetchAsset(bank.src);
        if (!response?.ok) throw new Error('combat-sfx asset unavailable');
        const bytes = await response.arrayBuffer();
        if (disposed || generation !== attempt) return false;
        if (!(bytes instanceof ArrayBuffer) || bytes.byteLength === 0 || bytes.byteLength > 4 * 1024 * 1024) {
          throw new Error('combat-sfx asset size invalid');
        }
        const decoded = await context.decodeAudioData(bytes);
        lastError = `duración ${Number(decoded?.duration).toFixed(2)}`;
        if (disposed || generation !== attempt) return false;
        // Allow encoder padding, but never accept the old bank: otherwise an
        // offline mismatch would silently cut off the appended enemy weapons.
        if (!Number.isFinite(decoded?.duration) || decoded.duration < bank.duration - .12 ||
            decoded.duration > bank.duration + .40) {
          throw new Error('combat-sfx atlas duration invalid');
        }
        buffer = decoded; failed = false;
        return true;
      } catch (error) {
        lastError = String(error?.message || error?.name || error).slice(0, 80);
        if (!disposed && generation === attempt) failed = true;
        return false;
      } finally {
        if (generation === attempt) loading = null;
      }
    })();
    return loading;
  }

  function play(name, {eventId = null, pan = 0} = {}) {
    if (disposed || !enabled || paused || volume <= 0 || !buffer || context.state !== 'running') return false;
    if (!Object.prototype.hasOwnProperty.call(bank.cues, name)) return false;
    const definition = bank.cues[name];
    if (!definition) return false;
    const id = typeof eventId === 'string' && eventId.length > 0 && eventId.length <= 160
      ? eventId : Number.isSafeInteger(eventId) && eventId >= 0 ? String(eventId) : null;
    if (id !== null && recentIds.has(id)) { dropped++; return false; }
    const now = context.currentTime;
    if (now - (lastPlayed.get(name) ?? -Infinity) < definition.cooldown) { remember(id); dropped++; return false; }
    prune();
    const matching = [...active].filter(record => record.name === name);
    if (matching.length >= definition.polyphony) { remember(id); dropped++; return false; }
    const weight = () => [...active].reduce((sum, record) => sum + record.level, 0);
    // Only higher-priority events can replace a playing burst. The entire
    // master peak is .70 (AAC overshoot measured separately); summed voice
    // gain stays below .95, retaining headroom for the existing music bus.
    while (active.size >= bank.voiceLimit || weight() + definition.gain > bank.gainBudget) {
      const candidate = [...active].filter(record => record.priority < definition.priority)
        .sort((a, b) => a.priority - b.priority || a.end - b.end)[0];
      if (!candidate) { remember(id); dropped++; return false; }
      stop(candidate); stolen++;
    }
    const index = variants.get(name) || 0;
    const segment = definition.variants[index % definition.variants.length];
    let source, gain, spatial = null, record;
    try {
      source = context.createBufferSource(); gain = context.createGain();
      source.buffer = buffer; gain.gain.setValueAtTime(definition.gain, now);
      source.connect(gain);
      if (context.createStereoPanner) {
        spatial = context.createStereoPanner(); spatial.pan.setValueAtTime(clamp(pan, -.75, .75), now);
        gain.connect(spatial); spatial.connect(bus);
      } else gain.connect(bus);
      record = {source, gain, pan: spatial, name, priority: definition.priority, level: definition.gain,
        end: now + segment.duration};
      active.add(record); source.onended = () => release(record);
      source.start(now, segment.offset, segment.duration);
    } catch {
      if (record) stop(record);
      else { disconnect(source); disconnect(gain); disconnect(spatial); }
      dropped++; return false;
    }
    variants.set(name, index + 1); lastPlayed.set(name, now); remember(id); played++;
    playedByCue.set(name, (playedByCue.get(name) || 0) + 1);
    return true;
  }

  return Object.freeze({
    load, play,
    setEnabled(value) { if (disposed) return; enabled = value === true; if (!enabled) stopAll(); },
    setPaused(value) { if (disposed) return; paused = value === true; if (paused) stopAll(); },
    setVolume(value) {
      if (disposed) return;
      volume = clamp(value, 0, 1);
      bus.gain.setTargetAtTime(volume, context.currentTime, .02);
      if (volume === 0) stopAll();
    },
    snapshot: () => Object.freeze({version: bank.version, ready: Boolean(buffer), loading: Boolean(loading),
      failed, lastError, disposed, paused, enabled, volume, activeVoices: active.size,
      activeGain: [...active].reduce((sum, record) => sum + record.level, 0),
      played, playedByCue: Object.freeze(Object.fromEntries(playedByCue)), dropped, stolen,
      decodedBytes: buffer ? buffer.length * buffer.numberOfChannels * 4 : 0}),
    dispose() {
      if (disposed) return;
      disposed = true; generation++; loading = null; stopAll(); buffer = null;
      lastPlayed.clear(); variants.clear(); recentIds.clear(); playedByCue.clear(); disconnect(bus);
    }
  });
}
