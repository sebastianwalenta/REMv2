# REM V2
- Second version of Remote Effect Manager. Simple ESP32 based program for controling effect and colecting data from RC models.

## WiFi credentials

Copy `src/config/secret.hh.example` to `src/config/secret.hh` and fill in the network name and password.
`secret.hh` is git-ignored. The Wokwi environments do not need it.

## Offline front-end

The model runs without internet access, so the ESP32 serves the whole UI itself - no CDN,
no web fonts, no remote images.

| Route | Served | Source |
|---|---|---|
| `/` | control page (HTML) | `Renderer::drawNew()` |
| `/style.css` | stylesheet streamed from flash | `src/frontend/style.css` |

`src/frontend/style.css` is the single source of truth for the styling. The build converts it
into a PROGMEM string in `src/frontend/assets/styleCss.hh` using the PlatformIO pre-script
`scripts/generate_web_assets.py` (manual run: `python scripts/generate_web_assets.py`). Edit the
`.css` file and build - the generated header is rewritten only when the CSS actually changed.

Rules for anything added to the page:

- never link `https://...` (CDN, fonts, tiles) - the model is offline
- embed small images (e.g. map markers) as inline SVG data URIs
- serve bigger assets from flash (PROGMEM) or from the file system

The OpenLayers map is switched off via `REM_ENABLE_OFFLINE_MAP` in `src/config/env.hh`:
`ol.js`/`ol.css` are not hosted by the firmware yet. The page, the marker and the tile URL
template are already offline-ready, so enabling it only needs the library (e.g. gzipped in
flash or LittleFS) plus local tiles at `/tiles/{z}/{x}/{y}.png`.

## Display

`DisplayController` shows one active `DisplayScreen`. It is switched and filled from the "Displej" box
on the control page:

| Screen | Content |
|---|---|
| Buffer | `DisplayToken`s rotating in a circular buffer (`DisplayRotator`) |
| Statický obsah | one text or image (`StaticScreen`) |
| registered by the model profile | an image picked from sensor data (`SensorScreen<T>`) |

Tokens can be pushed from anywhere (`setup()`, web handlers, actions):

```cpp
displayController->push(DisplayToken("REMv2"));
displayController->push(DisplayToken("Lights ON", 10000));
displayController->push(DisplayToken([]() { return std::to_string(millis()); }));
displayController->push(DisplayToken(&BOAT_UPRIGHT, 5000));
```

- the second argument is the TTL in ms counted from the push; without it the token stays forever
- a token with a TTL is shown immediately over any screen for one rotation interval, then it rotates in the buffer
- a function is re-read while its token is visible, an empty string skips the token
- a function must not call `DisplayController` itself
- a full buffer drops the oldest token with a limited TTL; when all are unlimited, `push()` returns `false`

A model profile sets the content by overriding `LoadDisplay()` and `LoadSensors()`; without that the
buffer shows the name, IP address, host name and signal. The profile editor generates both methods,
including the boat tilt screen, which needs an MPU6050 on the display I2C pins. The images available on
the page are listed in `src/display/bitmaps/BoatTilt.hh`, with a copy for the preview in
`tools/profile-editor/js/display.js`. The capacity and timing are set in `src/config/env.hh`.

| Request | Effect |
|---|---|
| `/display?screen=<index>` | switch the screen |
| `/display?action=push&text=<text>&ttl=<s>` | push a token, `ttl=0` is unlimited |
| `/display?action=static&text=<text>` | show a static text |
| `image=<index>` instead of `text` | the same with a registered image |
| `/display?remove=<id>` | remove a token |

The text is limited to 15 ASCII characters; the page strips diacritics. Changes made from the web are
lost on restart.

## Flash layout

The firmware uses the `min_spiffs.csv` partition table: two 1.875 MB application slots (OTA needs both) and
128 KB for files. OTA cannot change the partition table, so a device flashed with the older layout needs one
upload over USB (`pio run -t upload`). The Wokwi environments keep `default.csv`, because the simulator
loads only the application image.

## Simulation (Wokwi)

Each model has its own firmware environment and circuit, so it can be tried without the hardware:

| Model | Build | Circuit |
|---|---|---|
| RC Benchy | `pio run -e wokwi-benchy` | `wokwi/benchy/` |
| R18 | `pio run -e wokwi-r18` | `wokwi/r18/` |

1. Install the VS Code extension *Wokwi for VS Code* and activate its license.
2. Build the environment from the table.
3. Press F1, run *Wokwi: Select Config File* and pick the `wokwi.toml` of the model.
4. Press F1, run *Wokwi: Start Simulator* and open <http://localhost:8180>.

The page is reached through the Wokwi private gateway, which is listed as a feature for paying users.
The simulated firmware joins `Wokwi-GUEST`, so `secret.hh` is not needed. The circuits include an MPU6050
on the display pins for profiles with the boat tilt screen; click it during the simulation to change the
acceleration. The simulated OLED has 128x64 pixels, the firmware uses a 64x32 part of it.

For another profile copy a folder in `wokwi/` and its environment in `platformio.ini`, then change
`REM_MODEL_PROFILE`, the firmware paths and the LEDs. The profile has to be included in `modelprovider.cpp`.

## Profile editor (WYSIWYG)

`tools/profile-editor/index.html` is an offline editor for model profiles - open it straight
from the repo in a browser (no server, no build). The preview uses `src/frontend/style.css`, so it
looks exactly like the page the ESP32 serves.

- add/reorder groups and blocks (drag & drop), set names, GPIO pins, effects and start-up state
  (the On/Off buttons and sliders in the preview set the default state)
- display: screen after boot, buffer items with a TTL, static content and the boat tilt screen, with an OLED preview
- named pin sets (`const std::vector<int>`), pin and name validation
- **Export .hh** produces a header-only profile (`<ClassName>.hh`) - put it into
  `src/modelprofiles/` and register it in `modelprovider.cpp`
- **Import** reads existing profiles (`.cpp`/`.hh`) as well as its own exports

# TODO
- name for groups
- global action for group (for type)
- reporting RSSI
- react to event ARDUINO_EVENT_WIFI_STA_DISCONECTED (wifi.onevent)
- config HOSTNAME (wifi.setHostname())
- offline map: host ol.js/ol.css on the device + local tiles for the boating area
