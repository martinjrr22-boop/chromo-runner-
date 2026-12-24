# Chromo Run — Fase 1

Juego arcade 3D en formato vertical móvil (**9:16**) inspirado en **Pepsiman (PS1)** con estética retro/cyberpunk limpia, construido con HTML5, **Three.js** y JavaScript modular listo para empaquetar en Android con **Capacitor**.

## Estructura Modular

```text
├── capacitor.config.json   # Configuración lista para Android (webDir: "www")
├── package.json            # Scripts de vista previa local
└── www/
    ├── index.html          # Shell móvil 9:16, HUD y pantallas (Inicio, Pausa, Victoria, Game Over)
    ├── styles.css          # Estilos arcade retro/cyberpunk responsive
    └── js/
        ├── config.js       # Constantes de física, carriles, velocidad, puntaje y paleta
        ├── engine.js       # Motor 3D Three.js, cámara dinámica, iluminación ligera y partículas
        ├── player.js       # Personaje Chromo articulado, físicas, aura Dash, escudo y bote en cabeza
        ├── level.js        # Nivel 1 completo, obstáculos, +145 latas y Estación Expendedora
        ├── controls.js     # Controles por swipe táctil, botón Super Dash y teclado
        ├── audio.js        # Sintetizador Web Audio API retro-arcade (sin dependencias)
        ├── ui.js           # HUD, callouts, avisos de estado y récords en localStorage
        └── main.js         # Orquestador del bucle, colisiones, Close-Call y reinicio instantáneo
```

## Controles

| Acción | Móvil (Táctil) | Teclado |
| --- | --- | --- |
| Cambiar de carril (3 carriles) | Swipe Izquierda / Derecha | `←` / `→` o `A` / `D` |
| Salto / Doble salto | Swipe Arriba | `↑` / `W` / `Espacio` |
| Barrida / Caída rápida | Swipe Abajo | `↓` / `S` |
| **Super Dash** (rompe muros frágiles) | Botón táctil **SUPER DASH** | `Shift` / `E` / `F` |
| Pausa / Silenciar | Botones HUD | `P` o `Esc` / `M` |

## Mecánicas de Fase 1

1. **Close-Call**: Esquivar obstáculos sólidos al límite genera chispas 3D, aumenta el multiplicador (hasta `x8`) y recarga energía para el Super Dash.
2. **Trampa cómica (Bote de basura)**: Rozar o chocar con botes de basura los deja atorados en la cabeza de Chromo durante **4 segundos**, invirtiendo los controles izquierda/derecha con aviso visual y estrellas de mareo.
3. **Latas de energía (Escudo)**: Recolectar **100 latas** activa un escudo de energía temporal que absorbe un impacto fatal.
4. **Nivel 1 Contrarreloj**: Recorrido de 1,320 m hasta la **Estación Expendedora Chromo** con animación de victoria y reinicio instantáneo.

## Vista Previa Local

```bash
npm start
# Abre http://localhost:8080
```

## Empaquetado Android (Capacitor)

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```