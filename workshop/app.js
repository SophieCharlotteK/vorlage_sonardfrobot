/* Robotik-Workshop v0.2.1. Static site; no build tools required.
 * Serve with python -m http.server 8000, or GitHub Pages over HTTPS.
 * iOS custom-scheme handoff is experimental. Never infer app import success.
 */
'use strict';
(() => {
  /** @typedef {{id:string,number:string,title:string,description:string,extensions:string[],hex:string,filename:string,shareUrl:string,editorUrl:string,sizeBytes:number,sha256?:string}} Project */
  /** @type {Project} */
  const fallback = {
    id: 'sonar-dfrobot', number: '01', title: 'Sonar + DFRobot',
    description: 'Startprojekt für den Roboter mit Ultraschallsensor und Motorsteuerung.',
    extensions: ['Sonar', 'DFRobot Motor'],
    hex: 'projects/01-sonar-dfrobot/microbit-Vorlage_SonarDFrobot.hex',
    filename: 'microbit-Vorlage_SonarDFrobot.hex',
    shareUrl: 'https://makecode.microbit.org/_Kuoarcea6M3i',
    editorUrl: 'https://makecode.microbit.org/#pub:_Kuoarcea6M3i', sizeBytes: 1313292
  };
  const $ = (id) => document.getElementById(id);
  const primary = $('primary');
  const switchButtons = [...document.querySelectorAll('[data-platform]')];
  const instructions = {
    ios: ['Installiere die micro:bit-App, falls du sie noch nicht hast.', 'Tippe auf „In micro:bit-App öffnen“. Bestätige eine mögliche Systemabfrage.', 'Prüfe, ob die Vorlage im MakeCode-Editor der App erscheint. Bearbeite die Blöcke und tippe auf Download.'],
    android: ['Installiere die micro:bit-App, falls du sie noch nicht hast.', 'Lade die HEX-Datei herunter. Öffne sie unter Downloads in der Dateien-App (bei Bedarf „Öffnen mit“ oder „Teilen“ wählen).', 'Wähle micro:bit. Bearbeite die Blöcke im integrierten MakeCode-Editor und tippe auf Download.'],
    desktop: ['Öffne die Vorlage in MakeCode.', 'Bearbeite die Programmierblöcke.', 'Lade dein Programm herunter und übertrage es per USB auf den micro:bit.']
  };
  const appLinks = {
    ios: 'https://apps.apple.com/app/micro-bit/id1092687276',
    android: 'https://microbit.org/get-started/user-guide/mobile/',
    desktop: 'https://microbit.org/get-started/user-guide/transfer-code-to-the-microbit/'
  };
  /** @type {Project} */
  let project = fallback;
  let platform = detectPlatform();
  /** @type {{key:string,uri:string|null,error:boolean,promise:Promise<void>|null}} */
  let prepared = {key:'', uri:null, error:false, promise:null};

  /** iPadOS desktop mode reports MacIntel but has touch input. */
  function detectPlatform() {
    const ua = navigator.userAgent;
    if (/iPad|iPhone|iPod/i.test(ua) || (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua) || navigator.userAgentData?.platform === 'Android') return 'android';
    return 'desktop';
  }
  function showStatus(message, error=false) {
    $('status').textContent = message;
    $('status').classList.toggle('error', error);
    $('status').hidden = !message;
  }
  /** Encode the exact original bytes without overflowing the call stack. */
  function makeDeepLink(bytes) {
    const chunks = [];
    for (let i=0; i<bytes.length; i+=16384) chunks.push(String.fromCharCode(...bytes.subarray(i,i+16384)));
    return 'microbithex://?data:application/x-microbit-hex;base64,' + btoa(chunks.join(''));
  }
  /** Fetch before clicking, preserving transient activation for scheme launch. */
  function prepareIOS() {
    if (prepared.key === project.hex && (prepared.promise || prepared.uri)) return;
    const state = {key:project.hex, uri:null, error:false, promise:null};
    prepared = state;
    const selected = project;
    state.promise = (async () => {
      try {
        const response = await fetch(selected.hex, {cache:'no-cache'});
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes[0] !== 58 || (selected.sizeBytes && bytes.length !== selected.sizeBytes)) throw new Error('Ungültige HEX-Datei oder Dateigröße');
        if (selected.sha256 && window.crypto?.subtle) {
          const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
          const actual = [...hash].map(x => x.toString(16).padStart(2,'0')).join('');
          if (actual !== selected.sha256) throw new Error('Prüfsumme stimmt nicht überein');
        }
        state.uri = makeDeepLink(bytes);
      } catch (error) {
        state.error = true;
        console.warn('HEX-Datei für Deep Link nicht verfügbar', error);
      } finally {
        state.promise = null;
        if (prepared === state && platform === 'ios') updatePrimary();
      }
    })();
  }
  function label(element, text, symbol) {
    const span = document.createElement('span'); span.textContent=symbol; span.setAttribute('aria-hidden','true');
    element.replaceChildren(document.createTextNode(text),span);
  }
  function updatePrimary() {
    primary.removeAttribute('aria-disabled');
    primary.removeAttribute('download');
    $('download').hidden = platform === 'android';
    $('browser').hidden = platform === 'desktop';
    if (platform === 'ios') {
      if (prepared.key === project.hex && prepared.uri) {
        // A genuine user-clicked link, not an iframe or delayed automatic redirect.
        primary.href = prepared.uri;
        label(primary,'In micro:bit-App öffnen','↗');
        $('primary-note').textContent='Experimenteller Direktaufruf. Bestätige die Systemabfrage, falls sie erscheint.';
      } else if (prepared.key === project.hex && prepared.error) {
        primary.href=project.hex; primary.download=project.filename;
        label(primary,'HEX-Datei herunterladen','↓');
        $('primary-note').textContent='Direktaufruf nicht verfügbar. Verwende den Dateiimport oder den Chrome-Fallback.';
        $('download').hidden=true;
      } else {
        primary.removeAttribute('href'); primary.setAttribute('aria-disabled','true');
        label(primary,'Vorlage wird vorbereitet …','…');
        $('primary-note').textContent='Alternativ kannst du die HEX-Datei bereits speichern.';
      }
    } else if (platform === 'android') {
      primary.href=project.hex; primary.download=project.filename;
      label(primary,'HEX-Datei herunterladen','↓');
      $('primary-note').textContent='Danach: Downloads → Datei öffnen → micro:bit auswählen.';
    } else {
      primary.href=project.editorUrl;
      label(primary,'In MakeCode öffnen (Browser, nicht App)','↗');
      $('primary-note').textContent='Öffnet den Webeditor, nicht die micro:bit-App. Am Computer kannst du deinen micro:bit per USB programmieren.';
    }
    $('diagnostics').textContent=`Modus: ${platform} · HEX: ${project.sizeBytes.toLocaleString('de-DE')} Bytes` + (prepared.uri && prepared.key === project.hex ? ` · Deep Link: ${prepared.uri.length.toLocaleString('de-DE')} Zeichen (experimentell).` : '.') + ' · Kein physischer Gerätetest durchgeführt.';
  }
  function render() {
    $('project-number').textContent=project.number;
    $('project-title').textContent=project.title;
    $('project-description').textContent=project.description;
    $('extensions').replaceChildren(...project.extensions.map(x=>{const s=document.createElement('span');s.textContent=x;return s;}));
    $('download').href=project.hex; $('download').download=project.filename;
    $('browser').href=project.editorUrl;
    $('copy-fallback').value=project.shareUrl;
    $('copy-fallback').hidden=true;
    $('copy-option-fallback').value=project.shareUrl;
    $('copy-option-fallback').hidden=true;
    $('copy-option-status').hidden=true;
    $('option-one-title').textContent=platform==='ios'?'Vorlage direkt in der App öffnen':platform==='android'?'HEX-Datei herunterladen und in der App öffnen':'Vorlage in MakeCode am PC öffnen';
    switchButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.platform===platform)));
    $('steps').replaceChildren(...instructions[platform].map(x=>{const li=document.createElement('li');li.textContent=x;return li;}));
    $('app-store').href=appLinks[platform];
    $('app-store').textContent=platform==='desktop'?'Offizielle USB-Anleitung ↗':'micro:bit-App installieren ↗';
    const help = platform==='ios' ? 'Falls der Direktaufruf nicht klappt: Öffne diese Webseite in Chrome. Tippe auf „HEX-Datei speichern“ und wähle anschließend im Dateimenü die micro:bit-App. Alternativ: „In MakeCode öffnen (Browser, nicht App)“ → Download → Download → Öffnen (in Chrome).' : platform==='android' ? 'Öffne die HEX-Datei in der Dateien-App unter Downloads. Wähle micro:bit unter „Öffnen mit“ oder „Teilen“. Falls sie nicht angezeigt wird, prüfe, ob die aktuelle micro:bit-App installiert ist.' : 'Wenn du die Datei in MakeCode öffnen möchtest, wähle auf der Startseite Importieren → Datei importieren.';
    const p=document.createElement('p');p.textContent=help;
    const q=document.createElement('p');q.textContent='Alternativ in der micro:bit-App: Create Code → Startseite → Importieren → URL importieren (falls verfügbar). Verwende den kopierten Vorlagenlink.';
    $('help-text').replaceChildren(p,q);
    if (platform==='ios') prepareIOS();
    updatePrimary();
  }
  primary.addEventListener('click', event=>{
    if (primary.getAttribute('aria-disabled')==='true') {event.preventDefault();return;}
    if (platform==='ios' && prepared.uri && prepared.key===project.hex) {
      showStatus('Falls sich die App nicht öffnet, verwende „HEX-Datei speichern“ oder die Hilfe unten.');
    } else if (primary.hasAttribute('download')) {
      showStatus('Öffne nach dem Download die Datei in deiner Dateien-App und wähle micro:bit.');
    }
  });
  switchButtons.forEach(b=>b.addEventListener('click',()=>{platform=b.dataset.platform;showStatus('');render();}));
  /** Both copy buttons use the selected project's URL, with local accessible feedback. */
  async function copyProjectLink(fieldId, statusId) {
    const field=$(fieldId);
    const status=$(statusId);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API nicht verfügbar');
      await navigator.clipboard.writeText(project.shareUrl);
      field.hidden=true;
      status.textContent='Vorlagenlink kopiert! Öffne jetzt die micro:bit-App und folge Option 2.';
    } catch (error) {
      field.value=project.shareUrl;
      field.hidden=false;field.focus();field.select();
      status.textContent='Kopiere den angezeigten Link manuell und folge Option 2.';
    }
    status.classList.toggle('error',false);
    status.hidden=false;
  }
  $('copy').addEventListener('click',()=>copyProjectLink('copy-fallback','status'));
  $('copy-option').addEventListener('click',()=>copyProjectLink('copy-option-fallback','copy-option-status'));
  /** Load multiple projects and use ?projekt=<id> for worksheet-specific QR links. */
  async function init() {
    try {
      const response=await fetch('projects.json'); if (!response.ok) throw new Error('Projektliste nicht verfügbar');
      const config=await response.json();
      if (!Array.isArray(config.projects)||!config.projects.length) throw new Error('Keine Vorlagen');
      const wanted=new URLSearchParams(location.search).get('projekt');
      project=config.projects.find(p=>p.id===wanted)||config.projects[0];
      const nav=$('project-list');
      if (config.projects.length>1) {
        nav.replaceChildren(...config.projects.map(p=>{const a=document.createElement('a');a.textContent=`${p.number} · ${p.title}`;a.href=`?projekt=${encodeURIComponent(p.id)}`;if(p.id===project.id)a.setAttribute('aria-current','page');return a;}));
        nav.hidden=false;
      }
      if (wanted && wanted!==project.id) showStatus('Diese Vorlage wurde nicht gefunden. Es wird die erste Vorlage angezeigt.',true);
    } catch (error) {
      console.warn('Nutze die eingebaute Standardvorlage.',error);
      if (location.protocol==='file:') showStatus('Lokale Vorschau: Für den vollständigen App-Test bitte die Seite über HTTPS bereitstellen.');
    }
    render();
  }
  init();
})();
