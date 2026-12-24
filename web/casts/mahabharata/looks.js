// How each character looks. Pure data for engine/rig.js.
const GOLD = '#F2B01E', GOLD_LINE = '#B9780F';

export const looks = {
  krishna: {
    id: 'krishna', name: 'Krishna', skin: '#5FAEDB', blush: '#E87FA0', hair: '#1F2540', hairShine: '#4C5B95', locks: 'curl',
    crown: 'feather', metal: GOLD, crownLine: GOLD_LINE, accent: '#D13A2C', mark: 'u',
    cloth: '#F8B823', clothLine: '#C98510', border: '#D13A2C', sash: '#F2664F', sashEdge: GOLD, garland: true,
    eye: { up: 15, dn: 11, r: 11, wing: 9 }, earDrop: true, browW: 6,
  },
  bhishma: {
    id: 'bhishma', name: 'Bhishma', skin: '#E3AE7A', hair: '#F4F1EA', hairShine: '#B9BCC6', brow: '#DAD7D0', browW: 10, locks: 'long',
    crown: 'tall', metal: '#C9D2DC', crownLine: '#8492A3', accent: '#2F6FA8', mark: 'tilak',
    cloth: '#FFF8E9', clothLine: '#C9BBA0', border: '#2F6FA8', armor: '#8FA3B8', armorLine: '#5E7287',
    beard: 'long', beardColor: '#F4F1EA', beardLine: '#B9BCC6', moustache: 'bushy', eye: { up: 12, dn: 9, r: 9.5 }, earDrop: true,
  },
  drona: {
    id: 'drona', name: 'Drona', skin: '#C98650', hair: '#A9A39B', hairShine: '#6F6A64', brow: '#6F6A64', browW: 9,
    crown: 'topknot', metal: '#D99A3D', accent: '#D13A2C', mark: 'ash',
    cloth: '#F08A24', clothLine: '#B65C10', border: '#FFF1D0', sash: '#FFF1D0', sashEdge: '#D13A2C', thread: true, beads: '#A8623A',
    beard: 'full', beardColor: '#A9A39B', beardLine: '#6F6A64', moustache: 'bushy', back: 'quiver', eye: { up: 12, dn: 8, r: 9.5 },
  },
  shakuni: {
    id: 'shakuni', name: 'Shakuni', skin: '#D9A066', face: 'sharp', hair: '#1D1713', hairShine: '#5A4A40', locks: 'long', arch: 6,
    crown: 'turban', turban: '#3F2A56', turbanEdge: '#7E5AA6', plume: '#2F8F5B', metal: '#D9A62E', accent: '#2F8F5B',
    cloth: '#2F2140', clothLine: '#6B5288', border: '#2F8F5B', torso: '#5B3B7A', sleeve: '#5B3B7A', necklace: true,
    beard: 'point', beardLine: '#5A4A40', moustache: 'curl', held: 'dice', eye: { up: 13, dn: 8, r: 9, lid: 7, wing: 10 }, browW: 7,
  },
  yudhishthira: {
    id: 'yudhishthira', name: 'Yudhishthira', skin: '#EDBE8C', hair: '#241A14', hairShine: '#5A4A40', locks: 'long',
    crown: 'round', metal: GOLD, crownLine: GOLD_LINE, accent: '#12908C', mark: 'tilak',
    cloth: '#FFF1D0', clothLine: '#CDB585', border: '#12908C', sash: '#12908C', sashEdge: GOLD, necklace: true,
    moustache: 'thin', eye: { up: 13, dn: 10, r: 10 }, earDrop: true,
  },
  abhimanyu: {
    id: 'abhimanyu', name: 'Abhimanyu', skin: '#E8B07A', hair: '#2A1A12', hairShine: '#7A5540', build: 'slim',
    crown: 'band', metal: GOLD, accent: '#D13A2C',
    cloth: '#D13A2C', clothLine: '#8E1F17', border: GOLD, armor: '#F0A53A', armorLine: '#B9680F',
    eye: { w: 21, up: 19, dn: 14, r: 13.5, wing: 4 }, browW: 6, browY: -5,
  },
  arjuna: {
    id: 'arjuna', name: 'Arjuna', skin: '#B9793F', hair: '#1D1713', hairShine: '#5A4A40', locks: 'long',
    crown: 'tall', metal: GOLD, crownLine: GOLD_LINE, accent: '#1F7A4D', mark: 'tilak',
    cloth: '#1F7A4D', clothLine: '#0F4A2D', border: GOLD, armor: '#E0A028', armorLine: '#9C640C', moustache: 'thin', back: 'bow',
    eye: { up: 14, dn: 10, r: 10.5, wing: 9 },
  },
  draupadi: {
    id: 'draupadi', name: 'Draupadi', skin: '#B9764A', hair: '#1A1412', hairShine: '#54433B', locks: 'flow', parting: true, build: 'slim',
    crown: 'tikka', metal: GOLD, accent: '#E2497F', mark: 'bindi', nosering: true, bangles: 3,
    cloth: '#E2497F', clothLine: '#9C2550', border: GOLD, torso: '#7A1F4B', sleeve: '#7A1F4B', sash: '#E2497F', sashEdge: GOLD, necklace: true,
    eye: { w: 23, up: 16, dn: 11, r: 11.5, wing: 9, lash: true }, browW: 5.4, earDrop: true,
  },
};
