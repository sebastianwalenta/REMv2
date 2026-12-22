'use strict';
// UI translations. English is the primary language, Czech the secondary one.
//
// t('key', { name: 'x' }) looks the key up in the current language, falls back to English,
// and replaces {name} placeholders. A value can also be a function of the params (plurals).
// Static markup in index.html is translated via data-i18n / data-i18n-html /
// data-i18n-title / data-i18n-placeholder attributes (see applyStaticI18n).
// Adding a string = add the key to BOTH dictionaries below.

const LANG_KEY = 'rem-profile-editor-lang';
const LANGS = ['en', 'cs'];

// Czech plural: 1 -> one, 2-4 -> few, else many.
const csPl = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const enPl = (n, one, many) => (n === 1 ? one : many);

const I18N = {
  en: {
    // top bar
    'top.class': 'Profile class name (C++) – also the .hh file name',
    'top.undo': 'Undo (Ctrl+Z)',
    'top.redo': 'Redo (Ctrl+Y)',
    'fab.desktop': 'Desktop width – click for phone width',
    'fab.mobile': 'Phone width (390 px) – click for desktop width',
    'fab.edit': 'Edit mode – click for preview',
    'fab.preview': 'Preview – controls behave like on the device; click to edit',
    'top.new': 'New',
    'top.import': 'Import…',
    'top.export': 'Export .hh',
    'top.lang': 'Language',
    // tabs + code pane
    'tab.props': 'Properties',
    'tab.pins': 'Pins',
    'tab.issues': 'Checks',
    'tab.code': 'Code',
    'code.copy': 'Copy',
    'code.download': 'Download .hh',
    'code.registerTitle': 'Firmware registration',
    'code.registerHint': 'Save the file to <code>src/modelprofiles/</code> and add to <code>modelprovider.cpp</code>:',
    // import dialog
    'import.title': 'Import profile',
    'import.hint': 'Choose an existing profile (<code>.hh</code> and/or <code>.cpp</code>, e.g. <code>RCBenchyProfile.cpp</code>) or paste its code. Groups, blocks and named pin sets (<code>std::vector&lt;int&gt;</code>) are loaded.',
    'import.placeholder': '…or paste the profile’s C++ code here',
    'import.cancel': 'Cancel',
    'import.load': 'Load',
    'import.notesTitle': 'Import – notes:',

    // model labels
    'group.controll': 'On/Off',
    'group.action': 'Action (effect)',
    'group.slider': 'Slider 0–100 %',
    'group.inputSlider': 'Slider with number',
    'action.LinearBlinkAction': 'Sequential blink (one after another)',
    'action.BlinkAction': 'Blink all at once',
    'action.RandomBlinkAction': 'Random blink',
    'action.Action': 'No effect (empty Action)',
    'block.default': 'Block',
    'starter.front': 'Front lights',
    'starter.rear': 'Rear lights',

    // ESP32 pin notes
    'pin.missing': 'does not exist on the ESP32',
    'pin.flash': 'wired to the SPI flash – do not use',
    'pin.inputOnly': 'input only – cannot be used as an output',
    'pin.tx': 'UART0 TX (Serial) – driving it disturbs the serial line',
    'pin.rx': 'UART0 RX (Serial)',
    'pin.sda': 'DISPLAY_SDA in config/env.hh',
    'pin.scl': 'DISPLAY_SCL in config/env.hh',
    'pin.strap': 'strapping pin – an external pull-up/down may affect boot',

    // validation
    'val.classInvalid': 'Class name “{name}” is not a valid C++ identifier.',
    'val.classClash': 'Class name “{name}” clashes with an existing firmware class.',
    'val.noGroups': 'The profile has no groups – the page will be empty.',
    'val.setInvalid': 'Pin set “{name}” does not have a valid C++ name.',
    'val.setDup': 'Pin set “{name}” is defined twice.',
    'val.groupEmpty': 'Group {n} is empty (the device will draw an empty frame).',
    'val.unnamed': '(unnamed)',
    'val.noName': 'A block has no name – the firmware controls blocks by their name.',
    'val.nameDup': 'Name “{name}” is used more than once (the firmware compares names case-insensitively).',
    'val.nameChars': '“{label}”: the name contains a character that breaks the /control?name=… URL (& ? = # % + " < > \\).',
    'val.nameSpace': '“{label}”: the name starts or ends with a space.',
    'val.setMissing': '“{label}”: refers to a non-existent pin set “{set}”.',
    'val.noPins': '“{label}” has no pin assigned.',
    'val.pin': '“{label}”: GPIO {pin} – {note}.',
    'val.pinDup': '“{label}”: a pin is listed more than once.',
    'val.sliderRange': '“{label}”: the default value must be 0–100.',
    'val.maxPositive': '“{label}”: the maximum must be greater than 0.',
    'val.inputRange': '“{label}”: the default value must be 0–{max}.',
    'val.unknownEffect': '“{label}”: unknown effect {action}.',

    // import notes
    'imp.groupUnsupported': 'Group type “{type}” is not supported by the editor – skipped together with its blocks.',
    'imp.blockUnsupported': 'Block {cls} is not supported by the editor – skipped.',
    'imp.outsideGroup': '{cls} outside a supported group – skipped.',
    'imp.converted': '{cls} in a group of type {type} – converted to the group type.',
    'imp.nameNotString': 'Block name {name} is not a string literal – taken as plain text.',
    'imp.pinsUnknown': '“{name}”: pins “{pins}” could not be recognized.',
    'imp.effectUnknown': '“{name}”: the editor does not know effect {action} – set to LinearBlinkAction.',

    // device preview
    'canvas.dragGroup': 'Drag to reorder the group',
    'canvas.group': 'Group {n}',
    'canvas.groupType': 'Group type (BlockTypeEnum)',
    'canvas.addBlockTitle': 'Add a block',
    'canvas.up': 'Move up',
    'canvas.down': 'Move down',
    'canvas.dupGroup': 'Duplicate group',
    'canvas.delGroup': 'Delete group',
    'canvas.addGroup': 'Add group:',

    // properties pane
    'props.none': 'Nothing selected',
    'props.noneHint': 'Click a block or a group name in the preview on the left.',
    'props.tips': '• The <b>On/Off</b> buttons and sliders in the preview set the <b>default state after boot</b>.<br>' +
      '• Drag blocks and groups to move them (a block can be dropped into a group of another type too).<br>' +
      '• <span class="ed-kbd">Del</span> deletes, <span class="ed-kbd">Ctrl+D</span> duplicates, ' +
      '<span class="ed-kbd">Ctrl+Z</span>/<span class="ed-kbd">Ctrl+Y</span> undo/redo.<br>' +
      '• The work-in-progress profile is saved in your browser.',
    'props.groupType': 'Group type',
    'props.groupTypeHint': 'All blocks in a group share one type – changing it converts the blocks as well ({cls}).',
    'props.blockCount': 'Blocks: {n}',
    'props.addBlock': '+ Add block',
    'props.duplicate': 'Duplicate',
    'props.deleteGroup': 'Delete group',
    'props.deleteBlock': 'Delete block',
    'props.position': '· group {g}, position {p}',
    'props.name': 'Name (shown on the page and used as the identifier)',
    'props.pins': 'Pins',
    'props.ownPins': 'This block’s own pins',
    'props.setOption': 'Set: {name} {{pins}}',
    'props.sharedSet': 'You are editing the shared set <b>{name}</b> – the change applies to every block that uses it ({n}).',
    'props.pinsPlaceholder': 'e.g. 12, 14, 27',
    'props.pinsHint': 'Pin order matters for sequential effects. A dot on a number = pin with a note (hover over it).',
    'props.defOn': 'On after boot (default_state)',
    'props.defRun': 'Run after boot (default_state)',
    'props.effect': 'Effect',
    'props.defValPct': 'Default value (0–100 %)',
    'props.defVal': 'Default value',
    'props.max': 'Maximum (max_val, e.g. 180 for a servo)',
    'props.toSet': 'Save pins as a set',
    'props.toSetTitle': 'Saves this block’s pins as a named set (const std::vector<int>)',

    // pins pane
    'pins.title': 'Pin sets',
    'pins.intro': 'Named pin lists that are generated into the profile as <code>const std::vector&lt;int&gt;</code> and shared by blocks (e.g. <code>allBlockPins</code>).',
    'pins.varName': 'Variable name',
    'pins.delSet': 'Delete set (blocks keep their pins)',
    'pins.usedBy': ({ n }) => `Used by ${n} ${enPl(n, 'block', 'blocks')}${n ? '' : ' – unused sets are not generated into the .hh'}.`,
    'pins.newSet': '+ New set',
    'pins.usage': 'GPIO usage',
    'pins.empty': 'No pins yet.',

    // issues pane
    'issues.summary': ({ e, w }) => `${e} ${enPl(e, 'error', 'errors')}, ${w} ${enPl(w, 'warning', 'warnings')}`,
    'issues.ok': 'All good',
    'issues.okHint': 'The profile is ready to export.',

    // dialogs + toasts
    'confirm.deleteGroup': ({ g, n }) => `Delete group ${g} including its ${n} ${enPl(n, 'block', 'blocks')}?`,
    'confirm.new': 'Start a new empty profile? (You can get the current one back with Undo.)',
    'confirm.exportErrors': ({ n }) => `The profile has ${n} ${enPl(n, 'error', 'errors')} (see the Checks tab). The firmware may not compile or may not work correctly. Export anyway?`,
    'toast.converted': '“{name}” converted to {cls}',
    'toast.setCreated': 'Created set {name} – find it in the Pins tab',
    // export dialog ({file}/{cls} are passed in already HTML-escaped)
    'exp.title': 'Downloaded – what to do next',
    'exp.intro': 'The file <code>{file}</code> has been downloaded. For the firmware to use it:',
    'exp.s1Title': 'Move the file into the project',
    'exp.s1': 'Save it into the <code>src/modelprofiles/</code> folder:',
    'exp.s2Title': 'Include it',
    'exp.s2': 'Open <code>src/modelprofiles/modelprovider.cpp</code> and add the include next to the existing ones:',
    'exp.s3Title': 'Activate it',
    'exp.s3': 'In the <code>ModelProvider::ModelProvider()</code> constructor replace the current profile (e.g. <code>new RCBenchyProfile()</code>) with yours – only one profile can be active at a time:',
    'exp.s4Title': 'Build and upload',
    'exp.s4': 'Build the firmware and upload it to the ESP32 (PlatformIO → Upload, or from the terminal):',
    'exp.reimport': 'To change the profile later, open it here again via <b>Import…</b>',
    'exp.copy': 'Copy',
    'exp.copied': 'Copied ✓',
    'exp.again': 'Download again',
    'exp.close': 'Done',
    'toast.copied': 'Code copied to the clipboard',
    'toast.selected': 'The code is selected – copy it with Ctrl+C',
    'toast.importEmpty': 'Choose a file or paste some code',
    'toast.importNothing': 'No new GroupBlock(...) found in the code – is it the file with LoadModel()? (For existing profiles choose the .cpp)',
    'toast.imported': ({ g, b, notes }) => `Loaded ${g} ${enPl(g, 'group', 'groups')} and ${b} ${enPl(b, 'block', 'blocks')}` +
      (notes ? ` · ${notes} ${enPl(notes, 'note', 'notes')} in the console` : ''),
    'display.title': 'Display',
    'display.start': 'Screen after boot',
    'display.tilt': 'Boat tilt screen (MPU6050)',
    'display.tiltHint': 'Connect the MPU6050 to the same pins as the display (DISPLAY_SDA, DISPLAY_SCL).',
    'display.text': 'Text',
    'display.ttl': 'TTL (s, 0 = forever)',
    'display.forever': 'forever',
    'display.remove': 'Remove',
    'display.add': '+ Add to buffer',
    'display.hint': 'IP address, host name and signal are live values from the device. Everything can also be changed from the web page while the model is running.',
    'screen.buffer': 'Buffer',
    'screen.static': 'Static content',
    'screen.tilt': 'Boat tilt',
    'token.text': 'Text',
    'token.image': 'Image',
    'token.ip': 'IP address',
    'token.host': 'Host name',
    'token.signal': 'WiFi signal',
    'img.BOAT_UPRIGHT': 'Boat',
    'img.BOAT_RIGHT_45': 'Boat 45° right',
    'img.BOAT_RIGHT_90': 'Boat 90° right',
    'img.BOAT_LEFT_45': 'Boat 45° left',
    'img.BOAT_LEFT_90': 'Boat 90° left',
    'val.displayFull': 'Display: the buffer holds at most {max} items.',
    'val.displayEmpty': 'Display: the buffer is empty – the display will be blank after boot.',
    'val.displayText': 'Display: an item has no text.',
    'val.displayTtl': 'Display: TTL must be 0–{max} s.',
    'imp.displayUnknown': 'Display: “{code}” is not supported by the editor – skipped.',
    'cssMissing': 'Could not load <code>src/frontend/style.css</code> – open the editor straight from the repository (<code>tools/profile-editor/index.html</code>), otherwise the preview does not match the device.',
  },

  cs: {
    'top.class': 'Název třídy profilu (C++) – zároveň název souboru .hh',
    'top.undo': 'Zpět (Ctrl+Z)',
    'top.redo': 'Znovu (Ctrl+Y)',
    'fab.desktop': 'Šířka prohlížeče – kliknutím přepneš na šířku telefonu',
    'fab.mobile': 'Šířka telefonu (390 px) – kliknutím přepneš na šířku prohlížeče',
    'fab.edit': 'Režim úprav – kliknutím přepneš na náhled',
    'fab.preview': 'Náhled – ovládání se chová jako na zařízení; kliknutím přepneš na úpravy',
    'top.new': 'Nový',
    'top.import': 'Importovat…',
    'top.export': 'Export .hh',
    'top.lang': 'Jazyk',
    'tab.props': 'Vlastnosti',
    'tab.pins': 'Piny',
    'tab.issues': 'Kontrola',
    'tab.code': 'Kód',
    'code.copy': 'Kopírovat',
    'code.download': 'Stáhnout .hh',
    'code.registerTitle': 'Registrace ve firmwaru',
    'code.registerHint': 'Ulož soubor do <code>src/modelprofiles/</code> a v <code>modelprovider.cpp</code> přidej:',
    'import.title': 'Importovat profil',
    'import.hint': 'Vyber existující profil (<code>.hh</code> a/nebo <code>.cpp</code>, např. <code>RCBenchyProfile.cpp</code>), nebo vlož jeho kód. Načtou se skupiny, prvky a pojmenované sady pinů (<code>std::vector&lt;int&gt;</code>).',
    'import.placeholder': '…nebo sem vlož C++ kód profilu',
    'import.cancel': 'Zrušit',
    'import.load': 'Načíst',
    'import.notesTitle': 'Import – poznámky:',

    'group.controll': 'On/Off',
    'group.action': 'Akce (efekt)',
    'group.slider': 'Slider 0–100 %',
    'group.inputSlider': 'Slider s číslem',
    'action.LinearBlinkAction': 'Postupné blikání (jeden po druhém)',
    'action.BlinkAction': 'Blikání všech najednou',
    'action.RandomBlinkAction': 'Náhodné blikání',
    'action.Action': 'Žádný efekt (prázdná Action)',
    'block.default': 'Prvek',
    'starter.front': 'Přední světla',
    'starter.rear': 'Zadní světla',

    'pin.missing': 'na ESP32 neexistuje',
    'pin.flash': 'připojeno k SPI flash – nepoužívat',
    'pin.inputOnly': 'pouze vstup – nelze použít jako výstup',
    'pin.tx': 'UART0 TX (Serial) – výstup ruší sériovou linku',
    'pin.rx': 'UART0 RX (Serial)',
    'pin.sda': 'DISPLAY_SDA v config/env.hh',
    'pin.scl': 'DISPLAY_SCL v config/env.hh',
    'pin.strap': 'strapping pin – externí pull-up/down může ovlivnit boot',

    'val.classInvalid': 'Název třídy „{name}“ není platný C++ identifikátor.',
    'val.classClash': 'Název třídy „{name}“ koliduje s existující třídou ve firmwaru.',
    'val.noGroups': 'Profil nemá žádnou skupinu – stránka bude prázdná.',
    'val.setInvalid': 'Sada pinů „{name}“ nemá platný C++ název.',
    'val.setDup': 'Sada pinů „{name}“ je definovaná dvakrát.',
    'val.groupEmpty': 'Skupina {n} je prázdná (na zařízení se vykreslí prázdný rámeček).',
    'val.unnamed': '(bez názvu)',
    'val.noName': 'Prvek nemá název – firmware podle názvu prvky ovládá.',
    'val.nameDup': 'Název „{name}“ je použitý vícekrát (firmware porovnává názvy bez ohledu na velikost písmen).',
    'val.nameChars': '„{label}“: název obsahuje znak, který rozbije URL /control?name=… (& ? = # % + " < > \\).',
    'val.nameSpace': '„{label}“: název začíná nebo končí mezerou.',
    'val.setMissing': '„{label}“: odkazuje na neexistující sadu pinů „{set}“.',
    'val.noPins': '„{label}“ nemá přiřazený žádný pin.',
    'val.pin': '„{label}“: GPIO {pin} – {note}.',
    'val.pinDup': '„{label}“: některý pin je uvedený dvakrát.',
    'val.sliderRange': '„{label}“: výchozí hodnota musí být 0–100.',
    'val.maxPositive': '„{label}“: maximum musí být větší než 0.',
    'val.inputRange': '„{label}“: výchozí hodnota musí být 0–{max}.',
    'val.unknownEffect': '„{label}“: neznámý efekt {action}.',

    'imp.groupUnsupported': 'Skupina typu „{type}“ není v editoru podporovaná – přeskočena i s prvky.',
    'imp.blockUnsupported': 'Prvek {cls} není v editoru podporovaný – přeskočen.',
    'imp.outsideGroup': '{cls} mimo podporovanou skupinu – přeskočen.',
    'imp.converted': '{cls} ve skupině typu {type} – převeden na typ skupiny.',
    'imp.nameNotString': 'Název prvku {name} není řetězec – převzat jako text.',
    'imp.pinsUnknown': '„{name}“: piny „{pins}“ se nepodařilo rozpoznat.',
    'imp.effectUnknown': '„{name}“: efekt {action} editor nezná – nastaven LinearBlinkAction.',

    'canvas.dragGroup': 'Přetáhni pro změnu pořadí skupiny',
    'canvas.group': 'Skupina {n}',
    'canvas.groupType': 'Typ skupiny (BlockTypeEnum)',
    'canvas.addBlockTitle': 'Přidat prvek',
    'canvas.up': 'Posunout nahoru',
    'canvas.down': 'Posunout dolů',
    'canvas.dupGroup': 'Duplikovat skupinu',
    'canvas.delGroup': 'Smazat skupinu',
    'canvas.addGroup': 'Přidat skupinu:',

    'props.none': 'Nic není vybráno',
    'props.noneHint': 'Klikni na prvek nebo na název skupiny v náhledu vlevo.',
    'props.tips': '• Tlačítka <b>On/Off</b> a slidery v náhledu nastavují <b>výchozí stav po startu</b>.<br>' +
      '• Prvky i skupiny přesouvej tažením (prvek lze přetáhnout i do skupiny jiného typu).<br>' +
      '• <span class="ed-kbd">Del</span> smaže, <span class="ed-kbd">Ctrl+D</span> duplikuje, ' +
      '<span class="ed-kbd">Ctrl+Z</span>/<span class="ed-kbd">Ctrl+Y</span> zpět/znovu.<br>' +
      '• Rozpracovaný profil se ukládá v prohlížeči.',
    'props.groupType': 'Typ skupiny',
    'props.groupTypeHint': 'Všechny prvky ve skupině jsou stejného typu – změna typu převede i prvky ({cls}).',
    'props.blockCount': 'Prvků: {n}',
    'props.addBlock': '+ Přidat prvek',
    'props.duplicate': 'Duplikovat',
    'props.deleteGroup': 'Smazat skupinu',
    'props.deleteBlock': 'Smazat prvek',
    'props.position': '· skupina {g}, pozice {p}',
    'props.name': 'Název (zobrazí se na stránce a slouží jako identifikátor)',
    'props.pins': 'Piny',
    'props.ownPins': 'Vlastní piny tohoto prvku',
    'props.setOption': 'Sada: {name} {{pins}}',
    'props.sharedSet': 'Upravuješ sdílenou sadu <b>{name}</b> – změna se projeví u všech prvků, které ji používají ({n}).',
    'props.pinsPlaceholder': 'např. 12, 14, 27',
    'props.pinsHint': 'Pořadí pinů je důležité pro postupné efekty. Tečka u čísla = pin s poznámkou (najeď myší).',
    'props.defOn': 'Zapnuto po startu (default_state)',
    'props.defRun': 'Spustit po startu (default_state)',
    'props.effect': 'Efekt',
    'props.defValPct': 'Výchozí hodnota (0–100 %)',
    'props.defVal': 'Výchozí hodnota',
    'props.max': 'Maximum (max_val, např. 180 pro servo)',
    'props.toSet': 'Uložit piny jako sadu',
    'props.toSetTitle': 'Uloží piny tohoto prvku jako pojmenovanou sadu (const std::vector<int>)',

    'pins.title': 'Sady pinů',
    'pins.intro': 'Pojmenované seznamy pinů, které se v profilu vygenerují jako <code>const std::vector&lt;int&gt;</code> a prvky je sdílejí (např. <code>allBlockPins</code>).',
    'pins.varName': 'Název proměnné',
    'pins.delSet': 'Smazat sadu (prvky si piny ponechají)',
    'pins.usedBy': ({ n }) => `Používá ${n} ${csPl(n, 'prvek', 'prvky', 'prvků')}${n ? '' : ' – nevyužitá sada se do .hh negeneruje'}.`,
    'pins.newSet': '+ Nová sada',
    'pins.usage': 'Využití GPIO',
    'pins.empty': 'Zatím žádný pin.',

    'issues.summary': ({ e, w }) => `${e} ${csPl(e, 'chyba', 'chyby', 'chyb')}, ${w} upozornění`,
    'issues.ok': 'Vše v pořádku',
    'issues.okHint': 'Profil lze exportovat.',

    'confirm.deleteGroup': ({ g, n }) => `Smazat skupinu ${g} včetně ${n} ${csPl(n, 'prvku', 'prvků', 'prvků')}?`,
    'confirm.new': 'Začít nový prázdný profil? (Aktuální jde vrátit přes Zpět.)',
    'confirm.exportErrors': ({ n }) => `Profil má ${n} ${csPl(n, 'chybu', 'chyby', 'chyb')} (záložka Kontrola). Firmware se s ním nemusí zkompilovat nebo nebude správně fungovat. Exportovat přesto?`,
    'toast.converted': '„{name}“ převeden na {cls}',
    'toast.setCreated': 'Vytvořena sada {name} – najdeš ji v záložce Piny',
    'exp.title': 'Staženo – co dál',
    'exp.intro': 'Soubor <code>{file}</code> je stažený. Aby ho firmware použil:',
    'exp.s1Title': 'Přesuň soubor do projektu',
    'exp.s1': 'Ulož ho do složky <code>src/modelprofiles/</code>:',
    'exp.s2Title': 'Přidej include',
    'exp.s2': 'Otevři <code>src/modelprofiles/modelprovider.cpp</code> a přidej include vedle stávajících:',
    'exp.s3Title': 'Aktivuj profil',
    'exp.s3': 'V konstruktoru <code>ModelProvider::ModelProvider()</code> nahraď současný profil (např. <code>new RCBenchyProfile()</code>) svým – aktivní může být vždy jen jeden:',
    'exp.s4Title': 'Zkompiluj a nahraj',
    'exp.s4': 'Zkompiluj firmware a nahraj ho do ESP32 (PlatformIO → Upload, nebo z terminálu):',
    'exp.reimport': 'Pro pozdější úpravy profil znovu otevři tady přes <b>Importovat…</b>',
    'exp.copy': 'Kopírovat',
    'exp.copied': 'Zkopírováno ✓',
    'exp.again': 'Stáhnout znovu',
    'exp.close': 'Hotovo',
    'toast.copied': 'Kód zkopírován do schránky',
    'toast.selected': 'Kód je označený – zkopíruj ho Ctrl+C',
    'toast.importEmpty': 'Vyber soubor nebo vlož kód',
    'toast.importNothing': 'V kódu jsem nenašel žádné new GroupBlock(...) – je to soubor s LoadModel()? (U existujících profilů vyber .cpp)',
    'toast.imported': ({ g, b, notes }) => `Načteno ${g} ${csPl(g, 'skupina', 'skupiny', 'skupin')} a ${b} ${csPl(b, 'prvek', 'prvky', 'prvků')}` +
      (notes ? ` · ${notes} ${csPl(notes, 'poznámka', 'poznámky', 'poznámek')} v konzoli` : ''),
    'display.title': 'Displej',
    'display.start': 'Obrazovka po startu',
    'display.tilt': 'Obrazovka s náklonem lodi (MPU6050)',
    'display.tiltHint': 'MPU6050 zapoj na stejné piny jako displej (DISPLAY_SDA, DISPLAY_SCL).',
    'display.text': 'Text',
    'display.ttl': 'TTL (s, 0 = napořád)',
    'display.forever': 'napořád',
    'display.remove': 'Odebrat',
    'display.add': '+ Přidat do bufferu',
    'display.hint': 'IP adresa, název zařízení a signál jsou živé hodnoty ze zařízení. Za běhu jde všechno změnit i z webu.',
    'screen.buffer': 'Buffer',
    'screen.static': 'Statický obsah',
    'screen.tilt': 'Náklon lodi',
    'token.text': 'Text',
    'token.image': 'Obrázek',
    'token.ip': 'IP adresa',
    'token.host': 'Název zařízení',
    'token.signal': 'Signál WiFi',
    'img.BOAT_UPRIGHT': 'Loď',
    'img.BOAT_RIGHT_45': 'Loď 45° vpravo',
    'img.BOAT_RIGHT_90': 'Loď 90° vpravo',
    'img.BOAT_LEFT_45': 'Loď 45° vlevo',
    'img.BOAT_LEFT_90': 'Loď 90° vlevo',
    'val.displayFull': 'Displej: do bufferu se vejde nejvýš {max} položek.',
    'val.displayEmpty': 'Displej: buffer je prázdný – po startu nebude nic vidět.',
    'val.displayText': 'Displej: položka nemá text.',
    'val.displayTtl': 'Displej: TTL musí být 0–{max} s.',
    'imp.displayUnknown': 'Displej: „{code}“ editor nepodporuje – přeskočeno.',
    'cssMissing': 'Nenačetl se <code>src/frontend/style.css</code> – otevři editor přímo z repozitáře (<code>tools/profile-editor/index.html</code>), jinak náhled neodpovídá zařízení.',
  },
};

let lang = 'en';
try { const l = localStorage.getItem(LANG_KEY); if (LANGS.includes(l)) lang = l; } catch (e) { /* storage unavailable */ }

function t(key, params = {}) {
  const v = I18N[lang][key] ?? I18N.en[key];
  if (v === undefined) { console.warn('i18n: missing key', key); return key; }
  if (typeof v === 'function') return v(params);
  return v.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
}

function setLang(l) {
  if (!LANGS.includes(l)) return;
  lang = l;
  try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* storage unavailable */ }
  applyStaticI18n();
}

// Translates the static markup of index.html.
function applyStaticI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}
