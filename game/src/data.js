'use strict';
/* Salt & Starlight — story data: items, hotspots, examine writing, hints.
   The puzzle chain, in order:
     1. The seascape painting slides aside -> brass key.
     2. Brass key opens the desk drawer -> Elias's torn note.
     3. The note points at the stopped wall clock (8:47, in plain sight)
        -> safe keypad code 0847 -> iron crank handle.
     4. Crank winds the lamp mechanism -> its beam throws three painted
        signs onto the wall: wave, star, moon.
     5. Those signs open the glass cabinet dials -> heavy iron door key.
     6. Iron key opens the oak door. Out.                              */
(function () {
  var ITEMS = {
    brassKey: {
      id: 'brassKey', name: 'Brass key', glyph: '🗝️', cap: 'brass key',
      blurb: 'Small, warm from its hiding place, teeth like a tiny skyline. It smells faintly of linseed oil.'
    },
    tornNote: {
      id: 'tornNote', name: "Elias's torn note", glyph: '📜', cap: 'torn note',
      blurb: '“If the light dies, trust the hour it died. My safe keeps that hour — hour first, then the minutes, four figures, no mercy for a missing nought. — E.W.” Below, torn away: “…and when the lamp turns, read what it shows you…”'
    },
    crank: {
      id: 'crank', name: 'Iron crank handle', glyph: '⚙️', cap: 'crank',
      blurb: 'Heavy iron, polished where a palm has turned it ten thousand times. A square socket at one end; the other end is shaped like a wave.'
    },
    ironKey: {
      id: 'ironKey', name: 'Heavy iron door key', glyph: '🔑', cap: 'iron key',
      blurb: 'Cold, weighty, unmistakably the door key. Someone has scratched a tiny gull into the bow.'
    }
  };

  /* Hotspot rectangles in the 1280x720 room. Order matters only for
     overlap: earlier entries win the hover test. */
  var HOTSPOTS = [
    { id: 'painting', label: 'Seascape painting', x: 96,  y: 118, w: 252, h: 196 },
    { id: 'clock',    label: 'Stopped wall clock', x: 408, y: 96,  w: 118, h: 150 },
    { id: 'window',   label: 'Storm window', x: 566, y: 84,  w: 252, h: 288 },
    { id: 'chart',    label: 'Tide chart', x: 848, y: 104, w: 132, h: 176 },
    { id: 'cabinet',  label: 'Glass cabinet', x: 1004, y: 128, w: 138, h: 300 },
    { id: 'door',     label: 'Oak door', x: 1162, y: 118, w: 104, h: 452 },
    { id: 'books',    label: 'Bookshelf', x: 84,  y: 348, w: 196, h: 218 },
    { id: 'desk',     label: 'Writing desk', x: 330, y: 398, w: 330, h: 74 },
    { id: 'drawer',   label: 'Desk drawer', x: 448, y: 472, w: 168, h: 66 },
    { id: 'lampMech', label: 'Lamp mechanism', x: 700, y: 402, w: 150, h: 168 },
    { id: 'safe',     label: 'Iron wall safe', x: 884, y: 420, w: 122, h: 132 },
    { id: 'rug',      label: 'Worn rug', x: 400, y: 592, w: 430, h: 74 },
    { id: 'plant',    label: 'Salt-starved fern', x: 1024, y: 478, w: 96, h: 96 },
    { id: 'teapot',   label: 'Cold teapot', x: 356, y: 356, w: 64, h: 46 }
  ];

  var EXAMINE = {
    window: {
      title: 'The storm window', art: '🌊',
      text: 'Rain needling the glass, the sea shouldering the rocks below, and no lamp-beam sweeping the dark. A gull is sheltering on the sill, watching you with professional indifference.\n\nThe latch is painted shut — Elias never trusted a window he could open in a gale.'
    },
    chart: {
      title: 'Tide chart, this week', art: '🌙',
      text: 'High water, low water, moonrise, moonset — a week of the sea keeping its appointments in Elias\'s square hand.\n\nOne line is underlined twice, hard enough to tear the paper: “Lamp out — see clock. Everything else can wait for morning.”'
    },
    books: {
      title: 'The bookshelf', art: '📚',
      text: 'Signal codes, weather lore, three volumes of wreck reports, and a cookbook open at “Anything, With Salt”. The spines lean like tired sailors.\n\nA ribbon marks a page of star names. Nothing is hidden behind them — you check. Twice.'
    },
    desk: {
      title: 'The writing desk', art: '🕯️',
      text: 'A logbook, a stub of candle, spectacles folded with great care, and a half-written letter that begins “My dear Ruth, the light—” and stops.\n\nThe candle is still warm. Whatever happened here, it happened recently.'
    },
    rug: {
      title: 'The worn rug', art: '🧶',
      text: 'Faded waves, faded stars, a border of little moons — the whole night sea, woven flat. One corner is scuffed pale, as if something heavy is often dragged across it.\n\nUnderneath: floorboards, dust, and one very surprised spider. Nothing else.'
    },
    plant: {
      title: 'The salt-starved fern', art: '🌿',
      text: 'Elias\'s fern, thriving out of spite. A luggage label tied to the pot reads, in pencil: “Water when I forget. Which is often. Sorry.”'
    },
    teapot: {
      title: 'The cold teapot', art: '🫖',
      text: 'Stone cold, one cup poured and untouched. The tea has filmed over like a frozen pond.\n\nYou do not drink it. Some lines a person does not cross, even locked in.'
    }
  };

  /* Hints escalate per stage: a nudge, a pointer, then the plain truth.
     Stage is derived from progress in main.js. */
  var HINTS = {
    painting: [
      'Elias hid things where he looked every day. What hangs at eye level, crooked?',
      'The seascape painting is not flush with the wall. Click it.',
      'Click the painting — it slides aside, and there is a brass key behind it.'
    ],
    drawer: [
      'A small brass key wants a small brass lock. Where do keepers keep paper?',
      'Select the brass key in your inventory, then click the desk drawer.',
      'Use the brass key on the desk drawer. Take what is inside and read it.'
    ],
    safe: [
      'The note says the safe keeps an hour. Which object in this room tells an hour — and has stopped?',
      'Examine the wall clock. It stopped at 8:47. The note wants hour first, then minutes, four figures.',
      'The keypad code is 0847 — the stopped clock\'s time, with a leading nought. Click the safe and enter it.'
    ],
    crank: [
      'An iron crank wants a socket. What in this room is meant to turn?',
      'The lamp mechanism beside the window has a square socket. Select the crank, then click it.',
      'Use the crank handle on the lamp mechanism, then watch where the beam falls.'
    ],
    dials: [
      'The lamp beam showed three signs on the wall. Which lock in here takes signs instead of numbers?',
      'The glass cabinet has three symbol dials. The beam showed, left to right: wave, star, moon.',
      'Set the cabinet dials to wave, star, moon — then try the latch.'
    ],
    door: [
      'You are holding something heavy and iron. The oak door is right there.',
      'Select the iron door key, then click the oak door.',
      'Use the iron key on the door. Out you go.'
    ]
  };

  var SIGNS = [
    { id: 'wave',   glyph: '≈', name: 'wave' },
    { id: 'star',   glyph: '★', name: 'star' },
    { id: 'moon',   glyph: '☾', name: 'moon' },
    { id: 'shell',  glyph: '◎', name: 'shell' },
    { id: 'gull',   glyph: '⌒', name: 'gull' },
    { id: 'anchor', glyph: '⚓', name: 'anchor' }
  ];
  var DIAL_ANSWER = ['wave', 'star', 'moon'];
  var SAFE_CODE = '0847';
  var CLOCK_TEXT = '8:47';

  window.KeeperData = {
    ITEMS: ITEMS,
    HOTSPOTS: HOTSPOTS,
    EXAMINE: EXAMINE,
    HINTS: HINTS,
    SIGNS: SIGNS,
    DIAL_ANSWER: DIAL_ANSWER,
    SAFE_CODE: SAFE_CODE,
    CLOCK_TEXT: CLOCK_TEXT
  };
})();
