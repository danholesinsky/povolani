# Povolání

Statická hra v HTML, CSS a JavaScriptu pro Safari na iPadu. GitHub Pages publikuje kořen větve `main` pod cestou `/povolani/`. Používej relativní cesty.

## Ovládání a testy

- Celou hru musí jít ovládat prsty bez klávesnice, myši a hoveru. Používej Pointer Events, ošetři přerušení dotyku a omez potlačení gest jen na herní plochu, kde je to nutné.
- Ověř velikost dotykových cílů, změnu orientace, proměnlivou výšku okna Safari a bezpečné okraje. Zvuk spouštěj až po interakci uživatele.
- Otestuj pozastavení a návrat z pozadí. Při testování rozlišuj simulaci ve WebKitu od skutečného Safari na iPadu. Uveď, co bylo skutečně ověřeno.
- Lokální testovací servery vázej výhradně na `127.0.0.1`.

## Bezpečnost hry

- Text vkládej přes `textContent`, prvky vytvářej přes `createElement` nebo `createElementNS`. Nepoužívej `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` ani `new Function`.
- Přísně validuj parametry a fragment URL, zprávy postMessage včetně původu a odesílatele, window.name, importy a uložená data. Nikdy je nevkládej jako HTML. Při přidání externích vstupů znovu zvaž CSP a počítej s omezeními meta tagu.
- Projekty na stejném hostiteli GitHub Pages sdílejí origin. Neukládej citlivá data do cookies ani úložišť prohlížeče. Klíče hry pojmenuj s předponou `povolani:`.
- Preferuj provoz bez dalších síťových požadavků, CDN, externích fontů a analytiky. Grafiku drž lokálně, statické SVG v datové URL používej v prvku img.
- Závislosti minimalizuj, ověř původ a známé zranitelnosti. Ručně kopírované knihovny kontroluj a aktualizuj zvlášť. Při vkládání JS a CSS do HTML kontroluj výskyt uzavíracích značek script a style ve zdrojích.
- Vše v repozitáři považuj za veřejné. Nikdy necommituj tajemství, klíče, tokeny ani soubory .env. Před commitem ověř u autora i commitera adresu GitHub `@users.noreply.github.com`.

## Požadované nastavení GitHubu

Tento seznam popisuje cílové nastavení. Skutečný stav ověř na GitHubu.

- Vypni nepoužívanou Wiki, zapni Secret scanning a Push protection. Prověř spolupracovníky, secrets, proměnné, deploy keys a webhooky. Používej 2FA nebo passkeys a minimální oprávnění tokenů a SSH klíčů.
- Aktivní ruleset pro `~DEFAULT_BRANCH` má zakázat smazání a force push (deletion a non_fast_forward), bez výjimek a bez povinného PR.
- Actions ponech zapnuté pro vestavěné nasazení Pages. Výchozí token jen pro čtení, bez schvalování PR. Povol jen akce vlastněné GitHubem (selected, github_owned_allowed=true, verified_allowed=false, patterns_allowed=[]). Vyžaduj plný SHA a schválení běhů z forků pro všechny externí přispěvatele.
- U vlastních workflow nastav explicitní minimální permissions, odkazuj na akce přes 40znakový SHA a nikdy nekombinuj pull_request_target s checkoutem kódu z cizího PR.
- Vynucuj HTTPS. Prostředí github-pages má povolit jen main. Nenechávej osiřelý CNAME ani DNS záznamy. Zachovej vestavěné nasazení z větve, dokud není potřeba vlastní build.

## Pracovní postup

Komunikuj česky. Pracuj jen v repozitáři `danholesinsky/povolani`. Průběžně testuj, commituj a pushuj na `main`. Po pushi ověř úspěch nasazení daného commitu a funkčnost veřejné stránky.

## 3D zobrazení

Městečko používá lokální sestavení Three.js 0.187.0 z npm (licence MIT v `three.LICENSE`). Při aktualizaci ověř závislosti přes npm audit v oddělené pracovní složce. V ní vytvoř vstup vendor.js s tímto obsahem a sestav jej přes esbuild 0.28.2 příkazem `esbuild vendor.js --bundle --format=iife --global-name=T --minify --outfile=three.min.js`. Do projektu přenes jen výstup a licenci. Prověř i nabídku míst při nedostupném WebGL 2.

```js
export {WebGLRenderer,Scene,PerspectiveCamera,Fog,Color,HemisphereLight,DirectionalLight,Mesh,MeshStandardMaterial,MeshLambertMaterial,Group,Vector3,BoxGeometry,SphereGeometry,CylinderGeometry,ConeGeometry,IcosahedronGeometry,BufferAttribute,Matrix4,InstancedMesh,Object3D} from 'three';
```
