# Banco de combate v3 · procedencia

Elegidos por el propietario el 02/11/2026 en la sala de escucha (efectos
«potentes y cinematográficos»); los que él no oyó en ese papel se marcan
«decisión técnica». Todos son **CC0** (dominio público), descargados de
OpenGameArt.org el 02/11/2026 y copiados sin cambios. El banco se monta con
`scripts/build-combat-sfx-v3.py`.

| Archivo | Evento del juego | Autor · paquete | Página |
|---|---|---|---|
| kenney_laser4.mp3 | disparo de tu nave (elegido) | Kenney · 63 Digital sound effects | https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc |
| kenney_lowFrequency_explosion_000.ogg | enemigo derribado (elegido) | Kenney · Sci-Fi Sounds | https://opengameart.org/content/sci-fi-sounds |
| rubberduck_cannon_01.ogg | jefe destruido (elegido) | rubberduck · 25 CC0 bang / firework SFX | https://opengameart.org/content/25-cc0-bang-firework-sfx |
| nenadsimic_muffled_distant_explosion.wav | cola grave del jefe destruido (decisión técnica) | Nenad Simic · Muffled Distant Explosion | https://opengameart.org/content/muffled-distant-explosion |
| starninjas_impact_3.ogg | golpe a tu casco (elegido) | StarNinjas · 10 Impact/Shield Blocks | https://opengameart.org/content/10-impactshield-blocks |
| tad_doomsday_laser_cannon_medium.wav | láser grande del subguardián (elegido) | TAD · Doomsday Laser Cannon | https://opengameart.org/content/doomsday-laser-cannon-sound-effect |
| kenney_impactMetal_002.ogg | tu disparo golpea un blindaje (decisión técnica) | Kenney · Sci-Fi Sounds | https://opengameart.org/content/sci-fi-sounds |
| kenney_forceField_000.ogg | tu misil golpea a Atlas (decisión técnica) | Kenney · Sci-Fi Sounds | https://opengameart.org/content/sci-fi-sounds |
| kenney_thrusterFire_000.ogg | lanzar misil (decisión técnica) | Kenney · Sci-Fi Sounds | https://opengameart.org/content/sci-fi-sounds |
| blacklodge_beam_02.wav | carga de ataque de jefe (decisión técnica) | Black Lodge Games · 50 Free SciFi SoundFX | https://opengameart.org/content/50-free-scifi-soundfx-192khz-64-bit |
| rubberduck_shoot_01.ogg | disparo enemigo (decisión técnica) | rubberduck · 50 CC0 Sci-Fi SFX | https://opengameart.org/content/50-cc0-sci-fi-sfx |
| kenney_laserLarge_000.ogg | disparo enemigo pesado (decisión técnica) | Kenney · Sci-Fi Sounds | https://opengameart.org/content/sci-fi-sounds |

`combat_sfx_atlas_v3.wav` es el maestro que genera el script (no es un original).

## Añadidos del 17/11/2026 (más boom)

Sintetizados con código (`scripts/make-neon-boom-sfx.py`), sin muestras de terceros: no llevan licencia ajena.
Elegidos por el propietario en la sala de escucha del 17/11/2026 (opciones C, B y B). Sustituyen a los CC0 de
esos tres eventos; los CC0 sustituidos quedan en esta carpeta por si se quiere volver atrás.

| Archivo | Evento del juego |
|---|---|
| neon_boom_enemigo.wav | enemigo derribado |
| neon_boom_jefe.wav | jefe destruido |
| neon_boom_golpe.wav | golpe a tu casco |

## Ampliación 07/12/2026: sonido propio por cosa

Pedido del propietario (17/11/2026): cada arma, cada tipo de destrucción y el
escudo con su sonido. No se añaden archivos nuevos: son variantes (cambio de
tono y filtros de ffmpeg) de los mismos sonidos CC0 de esta carpeta, hechas en
`scripts/build-combat-sfx-v3.py`:

- `phaser-twin` (Gemelo): `kenney_laser4.mp3` en dos tonos, el segundo 55 ms después.
- `phaser-scatter` (Abanico): `rubberduck_cannon_01.ogg` + `kenney_laser4.mp3` más grave.
- `phaser-needle` (Aguja): `kenney_laserLarge_000.ogg` agudo y filtrado.
- `shield-hit` (escudo de la Égida): `kenney_forceField_000.ogg` agudo + `kenney_impactMetal_002.ogg`.
- `rock-break` (meteorito): `kenney_lowFrequency_explosion_000.ogg` grave + `starninjas_impact_3.ogg`.
- `debris-break` (balas, minas, bombas y chatarra derribadas): `starninjas_impact_3.ogg` + `kenney_impactMetal_002.ogg`.
