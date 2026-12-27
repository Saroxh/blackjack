// Icônes de l'interface. Une icône est un masque: elle prend la couleur du texte autour d'elle.
// <i class="ic" data-i="nom"></i>, ou --i:var(--i-nom) dans ui.css pour les boutons que le jeu redessine.
'use strict';
{
const I={
  gear:'<path d="M3 6.500h9M17.500 6.500H21M3 17.500h3.500M12 17.500h9"/><circle cx="14.700" cy="6.500" r="2.700"/><circle cx="9.200" cy="17.500" r="2.700"/>',
  help:'<circle cx="12" cy="12" r="9.500"/><path d="M9.200 9.300a2.900 2.900 0 1 1 4.300 2.500c-1 .6-1.500 1.200-1.500 2.300M12 17.300v.1"/>',
  shop:'<path d="M5 8h14l1 13H4zM8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500"/>',
  arcade:'<rect x="3" y="5" width="15" height="15" rx="2"/><path d="M8 10h5l-3 6M18 11h2.500V6.500"/><circle cx="20.500" cy="5" r="1.300" fill="#000"/>',
  gift:'<path d="M4 11h16v10H4zM2.800 7h18.400v4H2.800zM12 7v14M12 7C9 7 7 5.800 7.300 4.200 7.700 2.200 11 3 12 7zM12 7c3 0 5-1.200 4.700-2.800C16.300 2.200 13 3 12 7z"/>',
  trophy:'<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3.500c0 3 1.200 5 4 5.300M17 5h3.500c0 3-1.200 5-4 5.300M12 14v4M8 21h8M9.500 18h5"/>',
  cards:'<rect x="3.500" y="6" width="10.500" height="14.500" rx="1.800" transform="rotate(-8 8 13)"/><path d="M12 4.300l6.700 1.200a1.800 1.800 0 0 1 1.500 2.100l-1.700 9.700a1.800 1.800 0 0 1-1.500 1.500"/>',
  stats:'<path d="M4 20.500V13M10 20.500V4M16 20.500V9M21 20.500H2.500"/>',
  back:'<path d="M15 4l-8 8 8 8"/>',x:'<path d="M5.500 5.500l13 13M18.500 5.500l-13 13"/>',menu:'<path d="M4 11.500L12 4l8 7.500V20h-5.500v-5.500h-5V20H4z"/>',
  hit:'<path d="M12 4v16M4 12h16"/>',stand:'<path d="M7 13V6.500a1.500 1.500 0 0 1 3 0V11 4.500a1.500 1.500 0 0 1 3 0V11 6a1.500 1.500 0 0 1 3 0v6-3a1.500 1.500 0 0 1 3 0v5.500c0 4-2.500 6.500-6 6.500-3 0-4.500-1.300-6-4l-2.700-4.300a1.500 1.500 0 0 1 2.500-1.600z"/>',
  double:'<ellipse cx="12" cy="7" rx="7.500" ry="3.200"/><path d="M4.500 7v4.500c0 1.800 3.400 3.200 7.500 3.200s7.500-1.400 7.500-3.200V7M4.500 11.500V16c0 1.800 3.400 3.200 7.500 3.200s7.500-1.400 7.500-3.200v-4.500"/>',
  split:'<path d="M12 21v-6M12 15L5 8M12 15l7-7M5 13V8h5M19 13V8h-5"/>',hint:'<path d="M9 17.500h6M10 21h4M8.800 14.500C7 13.200 6 11.600 6 9.500a6 6 0 0 1 12 0c0 2.100-1 3.700-2.800 5v3H8.800z"/>',
  scan:'<path d="M3.500 8V3.500H8M16 3.500h4.500V8M20.500 16v4.500H16M8 20.500H3.500V16M8 8h3v3H8zM13.500 13.500h2.500V16M8 13.500h2.500V16H8z"/>',
  chip:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="M12 3v4.500M12 16.500V21M3 12h4.500M16.500 12H21"/>',
  star:'<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.300L12 17.100 6.400 20.200l1.200-6.300L3 9.600l6.300-.8z" fill="#000"/>',
  user:'<circle cx="12" cy="8" r="4.300"/><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7"/>',room:'<path d="M3 20.500h18M5 20.500V8l7-4.500L19 8v12.500M10 20.500V14h4v6.500"/>',cloth:'<path d="M3 8c3-2.500 6 2.500 9 0s6 2.500 9 0v10c-3 2.500-6-2.500-9 0s-6-2.500-9 0z"/>',deck:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M12 8.500l3 3.500-3 3.500L9 12z"/>',
  eye:'<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',swap:'<path d="M4 8h13l-3.500-3.500M20 16H7l3.500 3.500"/>',undo:'<path d="M4 9h10a5.500 5.500 0 0 1 0 11H8M4 9l4-4M4 9l4 4"/>',map:'<path d="M4 20c0-5 7-3 7-8s6-3 6-8"/><circle cx="4" cy="20" r="1.500"/><circle cx="17.500" cy="3.500" r="1.500"/>',share:'<path d="M12 15V3.500M8 7l4-4 4 4M5 12v8h14v-8"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',check:'<path d="M4.500 12.500l5 5 10-11"/>',smile:'<circle cx="12" cy="12" r="9.500"/><path d="M8 14c1 2 2.300 3 4 3s3-1 4-3M9 9v.5M15 9v.5"/>',plus:'<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500M19 7v6M16 10h6"/>'};
const css=Object.entries(I).map(([k,p])=>`--i-${k}:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${p.replace(/(\.\d*?[1-9])0+(?=\D)/g,'$1')}</svg>`)}")`).join(';');
const s=document.createElement('style');s.textContent=`:root{${css}}${Object.keys(I).map(k=>`[data-i=${k}]{--i:var(--i-${k})}`).join('')}`;document.head.append(s);
window.ic=k=>`<i class="ic" data-i="${k}"></i>`;
}
