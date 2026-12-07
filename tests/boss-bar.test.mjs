import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Barra grande del jefe (propietario 24/10, dec-barra-jefe): ejecuta el código
// real que pasa la vida al CSS y comprueba que las tres piezas encajan.
const source = readFileSync(new URL('../src/game/03-ui-game-flow.js', import.meta.url), 'utf8');
const slice = (from, to) => source.slice(source.indexOf(from), source.indexOf(to));

function harness() {
  const props = new Map();
  const bar = {style: {getPropertyValue: key => props.get(key) ?? '', setProperty: (key, value) => props.set(key, value)}};
  const ui = {atlasEncounter: {querySelector: selector => selector === '.boss-bar' ? bar : null}};
  const sandbox = vm.createContext({ui});
  vm.runInContext(slice('  function setBossBar(health)', '  function showBossHud('), sandbox);
  return {sandbox, props};
}

test('the boss bar receives the health, clamped between 0 and 1', () => {
  const {sandbox, props} = harness();
  for (const [health, expected] of [[.55, '0.55'], [1.4, '1'], [-2, '0'], [NaN, '0']]) {
    sandbox.setBossBar(health);
    assert.equal(props.get('--hp'), expected);
  }
});

test('both bosses update the painted bar and the three pieces share one size', () => {
  assert.equal(source.match(/setBossBar\(health\);/g)?.length, 2);
  assert.match(source, /<span class="boss-bar" aria-hidden="true">/);
  const manifest = JSON.parse(readFileSync(new URL('../ASSET_MANIFEST.json', import.meta.url), 'utf8'));
  const sizes = ['frame', 'fill', 'trail'].map(kind =>
    manifest.standalone.find(entry => entry.path === `assets/ui_boss_bar_${kind}_v1.webp`)?.dimensions);
  assert.deepEqual(sizes, ['1086x120', '1086x120', '1086x120']);
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  // La vida se vacía hacia la derecha: la muesca de furia (70 % del largo) marca el 30 %.
  assert.match(css, /clip-path:inset\(0 3\.2% 0 calc\(13\.3% \+ \(1 - var\(--hp,1\)\) \* 83\.5%\)\)/);
});

// Entrada del jefe (dec-narrativa-visual): el mundo se para 2,4 s y la tarjeta
// se apaga al terminar, al pausar o si el jefe ya no está.
function introHarness(extra = {}) {
  const classes = new Set();
  const view = {classList: {remove: name => classes.delete(name), add: name => classes.add(name)}};
  const sandbox = vm.createContext({$: () => view, subBoss: {}, atlasBoss: null, state: 'playing', ...extra});
  vm.runInContext(slice('  const BOSS_INTRO_SECONDS', '  function showBossIntro(kind)') +
    slice('  function endBossIntro()', '  // Barra grande del jefe'), sandbox);
  vm.runInContext('bossIntroTimer = BOSS_INTRO_SECONDS', sandbox);
  return {sandbox, classes};
}

test('the boss intro holds the world for 2.4 s and then lets it run', () => {
  const {sandbox} = introHarness();
  let held = 0;
  while (sandbox.bossIntroHolds(.1)) held++;
  assert.equal(held, 23);
  assert.equal(sandbox.bossIntroHolds(.1), false);
});

test('pausing or losing the boss ends the intro instead of freezing later', () => {
  for (const extra of [{state: 'paused'}, {subBoss: null}]) {
    const {sandbox} = introHarness(extra);
    assert.equal(sandbox.bossIntroHolds(.1), false);
    assert.equal(vm.runInContext('bossIntroTimer', sandbox), 0);
  }
  assert.match(source, /uiSound\("boss-alert"\);\n {4}showBossIntro\("subguardian"\);/);
  assert.match(source, /uiSound\("boss-alert"\);\n {4}showBossIntro\("atlas"\);/);
});
