// Знаки в поле 1080×1080 (108dp адаптивного значка ×10). Видно середину 720, важное держим в круге радиусом 330.
const C = { milk: '#fbeed8', milk2: '#ecd3ab', honey: '#f0ab4e', honey2: '#cf7f2c', gold: '#ffd07a', night: '#2c1a18', cocoa: '#4a2a22', terra: '#b5562f', moss: '#4f6147', berry: '#9a3f38' };
const bg = (id, a, b, cx = '50%', cy = '36%') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="72%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const gold = id => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.gold}"/><stop offset=".55" stop-color="${C.honey}"/><stop offset="1" stop-color="${C.honey2}"/></linearGradient>`;
const seam = (d, w = 15, c = C.honey) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const rect = f => `<rect width="1080" height="1080" fill="${f}"/>`;

export const MARKS = [
  { id: 'lp', name: 'Кружка из букв L и P', defs: bg('b1', '#6b8060', '#3c4c38') + gold('g1'), back: rect('url(#b1)'),
    // L — левая стенка и дно, P — правая стенка с ручкой; золотая P и есть последняя деталь
    fore: `<g transform="translate(540 540) scale(.92) translate(-585 -561)"><path d="M352 452H676V706H440Q352 706 352 640Z" fill="#7a4028"/><path d="M352 452H676V486Q640 510 595 488T514 488T433 488T352 488Z" fill="#a4623c"/>
      <path d="M306 330H398V628Q398 700 470 700H560L590 746L556 792H462Q306 792 306 640Z" fill="${C.milk}"/>
      <path fill-rule="evenodd" d="M610 330H726A146 146 0 0 1 726 622H702V792H588L622 746L592 700H610ZM702 422V530H726A54 54 0 0 0 726 422Z" fill="url(#g1)"/></g>` },
  { id: 'mug', name: 'Кружка без последнего осколка', defs: bg('b2', '#d07a45', '#8c3b22') + gold('g2') + `<clipPath id="c2"><path d="M300 372H690V648Q690 772 566 772H424Q300 772 300 648Z"/></clipPath>`, back: rect('url(#b2)'),
    fore: `<path d="M676 456H722A84 84 0 0 1 722 640H676" fill="none" stroke="${C.milk2}" stroke-width="54"/>
      <path d="M300 372H690V648Q690 772 566 772H424Q300 772 300 648Z" fill="${C.milk}"/>
      <g clip-path="url(#c2)"><path d="M300 640Q360 600 420 648T545 640T690 650V800H300Z" fill="${C.milk2}"/>
      <path d="M470 372L446 470L520 560L640 520L664 372Z" fill="#6d2c1b"/>${seam('M446 470L372 520L300 500', 17)}${seam('M520 560L506 660L560 772', 17)}${seam('M640 520L690 556', 17)}${seam('M372 520L392 640L330 720', 17)}</g>
      <g transform="translate(52 -128) rotate(12 556 466)"><path d="M470 372L446 470L520 560L640 520L664 372Z" fill="url(#g2)" stroke="${C.gold}" stroke-width="8" stroke-linejoin="round"/></g>` },
  { id: 'glaze', name: 'Глазурь с золотым осколком', defs: bg('b3', '#b9524a', '#7a2a28', '42%', '30%') + gold('g3'),
    back: rect('url(#b3)') + seam('M430 402L300 270L330 0', 22) + seam('M300 270L0 330', 22) + seam('M700 380L812 250L770 0', 22) + seam('M812 250L1080 210', 22) + seam('M748 600L900 690L1080 640', 22) + seam('M900 690L860 1080', 22) + seam('M560 742L520 900L590 1080', 22) + seam('M352 610L190 700L0 660', 22) + seam('M190 700L230 1080', 22),
    fore: `<path d="M430 402L700 380L748 600L560 742L352 610Z" fill="#3a1212"/><path d="M430 402L700 380L748 600L560 742L352 610Z" fill="none" stroke="${C.honey}" stroke-width="22" stroke-linejoin="round"/>
      <g transform="translate(34 -62) rotate(-13 550 560)"><path d="M430 402L700 380L748 600L560 742L352 610Z" fill="#1d0808" opacity=".4" transform="translate(-6 74)"/><path d="M352 610L560 742L748 600L756 642L566 786L356 652Z" fill="#a9601f" stroke="#a9601f" stroke-width="10" stroke-linejoin="round"/><path d="M430 402L700 380L748 600L560 742L352 610Z" fill="url(#g3)" stroke="${C.gold}" stroke-width="10" stroke-linejoin="round"/><path d="M458 432L672 414L684 468L446 556L398 590Z" fill="#fff3d6" opacity=".32"/></g>` },
  { id: 'cat', name: 'Кот с золотым ушком', defs: bg('b4', '#5a4a63', '#2f2437') + gold('g4') + `<clipPath id="c4"><path id="h4" d="M300 330Q300 286 340 306L452 372Q540 346 628 372L700 330V600Q800 640 762 700Q700 806 540 806Q276 806 276 588Q276 500 300 440Z"/></clipPath>`, back: rect('url(#b4)'),
    fore: `<path d="M306 318Q306 276 344 298L458 366Q540 346 622 366L770 480Q804 540 804 598Q804 806 540 806Q276 806 276 598Q276 540 306 478Z" fill="${C.milk}"/>
      <path d="M340 356L340 432L410 398Z" fill="#e9b196"/>
      ${seam('M622 366L664 470L770 480', 17)}${seam('M664 470L620 560', 17)}${seam('M276 640L350 676L372 790', 17)}
      <g transform="translate(34 -34) rotate(9 700 400)"><path d="M622 366L736 298Q774 276 774 318V480L664 470Z" fill="url(#g4)" stroke="${C.gold}" stroke-width="8" stroke-linejoin="round"/><path d="M740 352L740 430L672 396Z" fill="#c4772a"/></g>
      <g fill="none" stroke="${C.night}" stroke-width="20" stroke-linecap="round"><path d="M376 596Q416 636 456 596"/><path d="M624 596Q664 636 704 596"/><path d="M498 690Q520 712 540 690Q560 712 582 690"/></g><path d="M516 646H564L540 674Z" fill="#c96f5c" stroke="#c96f5c" stroke-width="10" stroke-linejoin="round"/>` },
];
export const svg = (m, o = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.box || '180 180 720 720'}"${o.size ? ` width="${o.size}" height="${o.size}"` : ''}><defs>${m.defs}</defs>${o.fore ? '' : m.back}${o.back ? '' : m.fore}</svg>`;
