# Quick Launch — PWA pro rychlé spouštění webů

Speed-dial dlaždice s favicony. Klik otevře web. Funguje jako ikona na ploše i offline (shell).

## Soubory
- `index.html` — aplikace
- `manifest.json` — název, ikony, celoobrazovkový režim
- `cloud.js`, `cloud-config.js` — záloha na Google Disk a ID klienta
- `soukromi.html` — ochrana soukromí
- `sw.js` — service worker (offline + auto-aktualizace, network-first)
- `icon-192.png`, `icon-512.png`, `icon-180.png`, `icon-maskable-512.png`

Všechny musí zůstat pohromadě v kořeni repozitáře.

## Nasazení na GitHub Pages
1. Nové **public** repo (např. `quick-launch`).
2. Nahraj **obsah** tohoto zipu (ne zip) do kořene.
3. Settings → Pages → Source **Deploy from a branch**, branch **main**, složka **/ (root)**.
4. Custom domain nech **prázdné**.
5. Adresa: `https://TVOJE-JMENO.github.io/quick-launch/`.

## Ikona na plochu
Otevři adresu v Chrome → ⋮ → **Přidat na plochu**. Poprvé s internetem (uloží se offline shell).

## Používání
- **+ Přidat** — vlož URL (ikona se stáhne z webu sama), volitelně vlastní název a ikonu.
- **hledat…** — filtruje dlaždice.
- **Upravit** — přepne do režimu úprav: klik na dlaždici otevře úpravu, křížek maže.
- **Nastavení** — záloha/obnova do souboru (i s vlastními ikonami).

## Záloha na Google Disk
- **Přihlásit přes Google** (rámeček nahoře nebo Nastavení). Každá změna se pak sama uloží do skryté složky aplikace na tvém Disku.
- Na novém telefonu nebo po resetu Chrome se stačí přihlásit a odkazy se vrátí.
- Ukládají se odkazy, ikony a volba „načíst čerstvě“. Soubory: `quick-launch.json` a jednou za měsíc kopie `quick-launch-RRRR-MM.json`.
- Víc zařízení: změny se stáhnou při otevření appky. Když se před stažením změní odkazy na obou, seznamy se spojí (smazaný odkaz se tak může vrátit).
- Přístup od Googlu platí asi hodinu. Obnovuje se až při další úpravě odkazů, spouštění webů to nezdržuje.
- ID klienta funguje jen na adrese povolené v Google Cloudu (`https://drumclock.github.io`).

## Pozn.
- Favicony se tahají z Google favicon služby a potřebují internet; když se nenačtou, ukáže se písmenko.
- Při úpravě appky zvyš ve `sw.js` číslo `quicklaunch-v12` → `-v13`.
