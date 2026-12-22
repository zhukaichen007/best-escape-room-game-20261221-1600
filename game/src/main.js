'use strict';
/* Salt & Starlight — game logic.
   One room, three locks, a clue in plain sight. The chain:
   painting -> brass key -> drawer -> torn note -> stopped clock (8:47)
   -> safe keypad 0847 -> crank -> lamp beam reveals wave/star/moon
   -> cabinet dials -> iron key -> oak door. No dead ends: every lock
   can be re-examined, hints escalate, and restart is always clean. */
(function () {
  var D = window.KeeperData;
  var A = window.KeeperAudio;
  var canvas = document.getElementById('room');
  var ctx = canvas.getContext('2d');
  var stage = document.getElementById('stage');

  function $(id) { return document.getElementById(id); }
  var el = {
    time: $('m-time'), moves: $('m-moves'), locks: $('m-locks'), hints: $('m-hints'),
    narrTitle: $('narr-title'), narrText: $('narr-text'),
    invSlots: $('inv-slots'), tooltip: $('tooltip'), toast: $('toast'),
    intro: $('overlay-intro'), examine: $('overlay-examine'),
    keypad: $('overlay-keypad'), dial: $('overlay-dial'),
    pause: $('overlay-pause'), win: $('overlay-win'),
    exEyebrow: $('ex-eyebrow'), exTitle: $('ex-title'), exArt: $('ex-art'),
    exText: $('ex-text'), exAction: $('ex-action'),
    kpDisplay: $('kp-display'), kpFeedback: $('kp-feedback'), kpGrid: $('kp-grid'),
    dialRow: $('dial-row'), dialFeedback: $('dial-feedback'),
    winStats: $('win-stats'), winGrade: $('win-grade'),
    btnSound: $('btn-sound')
  };

  var HINT_BUDGET = 6;
  var state = null;
  var toastTimer = null;
  var examineAction = null;
  var animT = 0;
  var lastFrame = performance.now();

  function freshState() {
    return {
      started: false, paused: false, won: false,
      elapsed: 0, moves: 0, hintsLeft: HINT_BUDGET, hintsUsed: 0,
      hintStage: null, hintLevel: 0,
      inventory: [], selected: null, usedItems: {},
      paintingMoved: false, brassKeyTaken: false,
      drawerOpen: false, noteTaken: false, clockSeen: false,
      safeOpen: false, crankTaken: false, crankFitted: false,
      lampOn: false, signsRevealed: false,
      cabinetOpen: false, ironKeyTaken: false, doorOpen: false,
      dials: [3, 4, 5], /* shell, gull, anchor — not the answer */
      dialFocus: 0,
      keypadEntry: '',
      hoverId: null, hoverRect: null, overlayOpen: true
    };
  }
  state = freshState();

  function locksOpened() {
    return (state.drawerOpen ? 1 : 0) + (state.safeOpen ? 1 : 0) + (state.cabinetOpen ? 1 : 0);
  }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function syncMeters() {
    el.time.textContent = fmtTime(state.elapsed);
    el.moves.textContent = String(state.moves);
    el.locks.textContent = locksOpened() + ' / 3';
    el.hints.textContent = String(state.hintsLeft);
  }
  function narrate(title, text) {
    el.narrTitle.textContent = title;
    el.narrText.textContent = text;
  }
  function toast(msg, bad) {
    el.toast.textContent = msg;
    el.toast.className = bad ? 'bad' : '';
    el.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, 2600);
  }
  function bump() { state.moves++; syncMeters(); }

  /* ---------------- inventory ---------------- */
  function has(id) { return state.inventory.indexOf(id) >= 0; }
  function give(id) {
    if (!has(id)) state.inventory.push(id);
    renderInventory();
  }
  function renderInventory() {
    el.invSlots.innerHTML = '';
    var slots = 6;
    for (var i = 0; i < slots; i++) {
      var id = state.inventory[i];
      var b = document.createElement('button');
      b.type = 'button';
      if (id) {
        var item = D.ITEMS[id];
        b.className = 'slot filled' + (state.selected === id ? ' selected' : '') +
          (state.usedItems[id] ? ' used' : '');
        b.title = item.name + ' — click to select, click again to examine';
        b.setAttribute('aria-label', item.name);
        b.innerHTML = '<span class="glyph">' + item.glyph + '</span><span class="cap">' + item.cap + '</span>';
        (function (itemId) {
          b.addEventListener('click', function () { onInventoryClick(itemId); });
        })(id);
      } else {
        b.className = 'slot empty';
        b.disabled = true;
        b.innerHTML = '<span class="glyph">·</span><span class="cap">empty</span>';
      }
      el.invSlots.appendChild(b);
    }
  }
  function onInventoryClick(id) {
    if (!state.started || state.paused || state.won) return;
    A.unlock();
    if (state.selected === id) {
      var item = D.ITEMS[id];
      A.play('paper');
      showExamine('IN YOUR POCKET', item.name, item.glyph, item.blurb, null);
      return;
    }
    state.selected = id;
    A.play('click');
    narrate(D.ITEMS[id].name + ' selected.',
      'Now click where to use it. Click the item again to examine it closely.');
    renderInventory();
  }
  function deselect() { state.selected = null; renderInventory(); }

  /* ---------------- overlays ---------------- */
  function anyOverlay() {
    return !el.intro.hidden || !el.examine.hidden || !el.keypad.hidden ||
      !el.dial.hidden || !el.pause.hidden || !el.win.hidden;
  }
  function refreshOverlayFlag() {
    state.overlayOpen = anyOverlay();
    el.tooltip.hidden = true;
  }
  function showExamine(eyebrow, title, art, text, action) {
    el.exEyebrow.textContent = eyebrow || 'EXAMINE';
    el.exTitle.textContent = title;
    el.exArt.innerHTML = art || '';
    el.exText.textContent = text;
    examineAction = action || null;
    if (action) {
      el.exAction.hidden = false;
      el.exAction.textContent = action.label;
    } else {
      el.exAction.hidden = true;
    }
    el.examine.hidden = false;
    refreshOverlayFlag();
  }
  function closeExamine() {
    el.examine.hidden = true;
    examineAction = null;
    refreshOverlayFlag();
  }
  el.exAction.addEventListener('click', function () {
    if (examineAction) { var fn = examineAction.fn; closeExamine(); fn(); }
  });
  $('ex-close').addEventListener('click', function () { A.play('click'); closeExamine(); });

  /* ---------------- stage / hints ---------------- */
  function currentStage() {
    if (!state.brassKeyTaken) return 'painting';
    if (!state.noteTaken) return 'drawer';
    if (!state.safeOpen) return 'safe';
    if (!state.signsRevealed) return 'crank';
    if (!state.cabinetOpen) return 'dials';
    return 'door';
  }
  function askHint() {
    if (!state.started || state.won || state.paused) return;
    if (state.hintsLeft <= 0) {
      narrate('No hints left.', 'The room has told you all it will. Everything you need is still in plain sight — re-read the note, re-check the clock, watch the beam.');
      A.play('deny');
      return;
    }
    var stageId = currentStage();
    if (state.hintStage !== stageId) { state.hintStage = stageId; state.hintLevel = 0; }
    var list = D.HINTS[stageId];
    var text = list[Math.min(state.hintLevel, list.length - 1)];
    state.hintLevel++;
    state.hintsLeft--;
    state.hintsUsed++;
    A.play('hint');
    narrate('A thought, ' + (state.hintLevel === 1 ? 'half-formed…' : state.hintLevel === 2 ? 'clearer now…' : 'plain as lamplight.'), text);
    toast('Hint used · ' + state.hintsLeft + ' left');
    syncMeters();
  }

  /* ---------------- taking things ---------------- */
  function takeBrassKey() {
    state.brassKeyTaken = true;
    give('brassKey');
    A.play('pick');
    narrate('Brass key taken.', 'Small and warm, with a skyline of teeth. A key this size opens something personal — a drawer, a box, a diary.');
    toast('🗝️ Brass key added to inventory');
    syncMeters();
  }
  function takeNote() {
    state.noteTaken = true;
    give('tornNote');
    A.play('paper');
    showExamine('FOUND IN THE DRAWER', "Elias's torn note", '📜', D.ITEMS.tornNote.blurb, null);
    narrate('A torn note, in a square, careful hand.', '“Trust the hour it died…” The rest is torn away. Click the note in your inventory twice to re-read it any time.');
    toast('📜 Torn note added to inventory');
    syncMeters();
  }
  function takeCrank() {
    state.crankTaken = true;
    give('crank');
    A.play('pick');
    narrate('Iron crank handle taken.', 'Heavy, palm-polished, with a square socket. Something in this room is built to be wound.');
    toast('⚙️ Crank handle added to inventory');
    syncMeters();
  }
  function takeIronKey() {
    state.ironKeyTaken = true;
    give('ironKey');
    A.play('pick');
    narrate('Heavy iron door key taken.', 'Cold and certain. A tiny gull is scratched into the bow. The oak door is waiting.');
    toast('🔑 Iron door key added to inventory');
    syncMeters();
  }

  /* ---------------- using items ---------------- */
  function useItemOn(itemId, targetId) {
    if (itemId === 'brassKey' && targetId === 'drawer') {
      if (state.drawerOpen) { narrate('Already open.', 'The drawer stands open; the brass key has done its work.'); return true; }
      state.drawerOpen = true;
      state.usedItems.brassKey = true;
      deselect();
      A.play('unlock'); setTimeout(function () { A.play('drawer'); }, 220);
      narrate('The brass key turns like a secret kept.', 'Lock one, open. Inside the drawer: a torn note, weighted down with a smooth grey pebble.');
      toast('🔓 Lock 1 of 3 open — the drawer');
      syncMeters();
      return true;
    }
    if (itemId === 'crank' && targetId === 'lampMech') {
      if (state.signsRevealed) { narrate('The lamp is already turning.', 'Its beam rests on the wall: wave, star, moon. You will not forget those.'); return true; }
      state.crankFitted = true;
      state.usedItems.crank = true;
      deselect();
      A.play('crank');
      narrate('The crank seats with a clunk. You wind…', 'Gears complain, then sing. The lens drum wakes, brightens — and its beam throws three old painted signs onto the wall beside the tide chart.');
      setTimeout(function () {
        state.lampOn = true;
        state.signsRevealed = true;
        A.play('reveal');
        narrate('Wave. Star. Moon.', 'Three signs in faded paint, invisible until the beam found them — left to right: ≈ wave, ★ star, ☾ moon. Somewhere in this room, a lock takes signs instead of numbers.');
        toast('✦ The beam reveals: wave · star · moon');
        syncMeters();
      }, 900);
      syncMeters();
      return true;
    }
    if (itemId === 'ironKey' && targetId === 'door') {
      winGame();
      return true;
    }
    if (itemId === 'tornNote') {
      A.play('paper');
      showExamine('IN YOUR POCKET', "Elias's torn note", '📜', D.ITEMS.tornNote.blurb, null);
      return true;
    }
    return false;
  }
  function wrongUse(itemId, targetId) {
    A.play('locked');
    var item = D.ITEMS[itemId];
    var lines = {
      brassKey: 'The brass key does not belong there. Small key, small lock — think furniture, not doors.',
      crank: 'The crank finds no socket there. It wants machinery — something built to turn.',
      ironKey: 'The iron key is for one lock only, and it is made of oak and iron bands.',
      tornNote: 'Waving the note at it changes nothing. Reading it might.'
    };
    narrate('That does nothing.', lines[itemId] || ('The ' + item.name.toLowerCase() + ' has no business there.'));
  }

  /* ---------------- hotspot actions ---------------- */
  function onHotspot(id) {
    if (!state.started || state.paused || state.won || anyOverlay()) return;
    A.unlock();
    bump();
    if (state.selected) {
      var itemId = state.selected;
      if (useItemOn(itemId, id)) return;
      wrongUse(itemId, id);
      return;
    }
    switch (id) {
      case 'painting':
        if (!state.paintingMoved) {
          state.paintingMoved = true;
          A.play('slide');
          narrate('The painting slides aside on hidden runners.', 'Behind it, a shallow niche — and a brass key hanging on a nail, exactly where a keeper would reach for it every day.');
          toast('A hiding place, in plain sight');
        } else if (!state.brassKeyTaken) {
          showExamine('BEHIND THE PAINTING', 'A brass key on a nail', '🗝️',
            'It hangs in a niche cut into the plaster, dust-free where fingers have lifted it a thousand times.', 
            { label: 'Take the brass key', fn: takeBrassKey });
        } else {
          narrate('The niche behind the painting.', 'Only a nail, and dust, and the faint rectangle where the key used to hang.');
          A.play('click');
        }
        break;
      case 'clock':
        state.clockSeen = true;
        A.play('bell');
        showExamine('EXAMINE', 'The stopped wall clock', '<span class="big-clock">' + D.CLOCK_TEXT + '</span>',
          'The pendulum hangs still and slightly askew. The hands stopped at eight forty-seven — hour hand nearing nine, minute hand on the forty-seven — and the red second hand died pointing at the ceiling.\n\nNo tick. No tock. Whatever happened in this room, the clock remembers when.',
          null);
        narrate('Eight forty-seven. Stopped.', 'The clock has been telling you the time of the trouble since you walked in. In plain sight, the whole while.');
        break;
      case 'drawer':
        if (!state.drawerOpen) {
          A.play('locked');
          narrate('Locked fast.', has('brassKey')
            ? 'A small brass escutcheon. Select the brass key in your inventory, then click the drawer.'
            : 'A small brass escutcheon, and no key in your pocket that fits it. Elias hid his keys close, surely.');
        } else if (!state.noteTaken) {
          showExamine('INSIDE THE DRAWER', 'A torn note', '📜',
            'Weighted with a smooth grey pebble, torn across the middle. The handwriting is square and careful, even rushed.',
            { label: 'Take and read the note', fn: takeNote });
        } else {
          narrate('The open drawer.', 'Pebble, pencil stubs, a spare wick, string saved for no reason. The note was the treasure.');
          A.play('drawer');
        }
        break;
      case 'safe':
        if (!state.safeOpen) { openKeypad(); }
        else if (!state.crankTaken) {
          showExamine('INSIDE THE SAFE', 'An iron crank handle', '⚙️',
            'Resting on green baize like a crown jewel: a heavy iron crank, its handle polished bright by a keeper\'s palm.',
            { label: 'Take the crank handle', fn: takeCrank });
        } else {
          narrate('The open safe.', 'Empty but for a smell of iron and machine oil. Elias kept exactly one thing in here, and you are holding it.');
          A.play('click');
        }
        break;
      case 'lampMech':
        if (state.signsRevealed) {
          narrate('The lamp mechanism, turning.', 'The beam rests on the wall: ≈ wave, ★ star, ☾ moon. Through the window, far off, its twin answers the dark.');
          A.play('click');
        } else if (has('crank')) {
          narrate('A square socket, waiting.', 'Select the crank handle in your inventory, then click the mechanism to fit and wind it.');
          A.play('click');
        } else {
          showExamine('EXAMINE', 'The lamp mechanism', '⚙️',
            'A brass column, a great toothed gear, and a Fresnel lens drum gone dark. On its flank, a square socket — empty. A plaque reads: LAMP · WIND DAILY.\n\nThe crank that fits this socket is kept somewhere safe. Very safe, knowing Elias.',
            null);
        }
        break;
      case 'cabinet':
        if (!state.cabinetOpen) { openDial(); }
        else if (!state.ironKeyTaken) {
          showExamine('INSIDE THE CABINET', 'A heavy iron key', '🔑',
            'Hanging on a hook among bottles and charts, where it has presumably hung every night of Elias\'s keeping. It is heavier than it looks.',
            { label: 'Take the iron door key', fn: takeIronKey });
        } else {
          narrate('The open cabinet.', 'Bottles, a sextant, rolled charts — and an empty hook, swinging very slightly.');
          A.play('cabinet');
        }
        break;
      case 'door':
        if (has('ironKey')) {
          narrate('The oak door.', 'Select the heavy iron key in your inventory, then click the door. Nearly out.');
          A.play('locked');
        } else {
          A.play('locked');
          narrate('Locked, and honestly built.', 'Oak planks, iron bands, a keyhole like a small dark mouth. The draught underneath smells of rain and freedom. You need its key — Elias would keep it behind one of his locks.');
        }
        break;
      default:
        if (D.EXAMINE[id]) {
          var ex = D.EXAMINE[id];
          A.play(id === 'window' ? 'gull' : 'click');
          showExamine('EXAMINE', ex.title, ex.art, ex.text, null);
        }
    }
    syncMeters();
  }

  /* ---------------- keypad safe ---------------- */
  function renderKeypad() {
    var spans = el.kpDisplay.children;
    for (var i = 0; i < 4; i++) {
      spans[i].textContent = state.keypadEntry[i] || '·';
    }
  }
  function openKeypad() {
    state.keypadEntry = '';
    el.kpFeedback.textContent = state.clockSeen
      ? 'Brass buttons, worn smooth. Four figures. The room already told you the hour…'
      : 'Brass buttons, worn smooth. Four figures, and no hint on the safe itself.';
    renderKeypad();
    el.keypad.hidden = false;
    A.play('click');
    refreshOverlayFlag();
  }
  function closeKeypad() {
    el.keypad.hidden = true;
    refreshOverlayFlag();
  }
  function keypadPress(ch) {
    if (el.keypad.hidden || state.safeOpen) return;
    if (ch === 'C') {
      state.keypadEntry = '';
      el.kpFeedback.textContent = 'Cleared. The safe waits, patient as iron.';
      A.play('click');
    } else if (ch === '⌫') {
      state.keypadEntry = state.keypadEntry.slice(0, -1);
      A.play('click');
    } else if (/^[0-9]$/.test(ch) && state.keypadEntry.length < 4) {
      state.keypadEntry += ch;
      A.play('keypad', Number(ch));
      el.kpFeedback.textContent = state.keypadEntry.length === 4
        ? 'Four figures. The mechanism thinks it over…'
        : '…';
    }
    renderKeypad();
    if (state.keypadEntry.length === 4) {
      setTimeout(submitCode, 380);
    }
  }
  function submitCode() {
    if (state.keypadEntry.length !== 4 || state.safeOpen) return;
    bump();
    if (state.keypadEntry === D.SAFE_CODE) {
      state.safeOpen = true;
      A.play('safeOpen');
      el.kpFeedback.textContent = 'Eight forty-seven. The bolts draw back like a held breath released.';
      renderKeypad();
      setTimeout(function () {
        closeKeypad();
        narrate('Lock two, open. 0847 — the hour the light died.', 'Inside the safe, on green baize, rests a heavy iron crank handle. Click the safe to take it.');
        toast('🔓 Lock 2 of 3 open — the safe');
        syncMeters();
      }, 850);
    } else {
      A.play('deny');
      el.kpDisplay.classList.remove('shake');
      void el.kpDisplay.offsetWidth;
      el.kpDisplay.classList.add('shake');
      el.kpFeedback.textContent = 'A dull clunk. Wrong. The note said: the hour it died, hour first, then minutes, four figures, no mercy for a missing nought.';
      state.keypadEntry = '';
      setTimeout(renderKeypad, 420);
      narrate('The safe refuses.', 'Wrong code. Somewhere in this room, a stopped clock is still telling the right one.');
    }
    syncMeters();
  }
  (function buildKeypad() {
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = ch;
      if (ch === 'C' || ch === '⌫') b.className = 'wide';
      b.setAttribute('aria-label', ch === '⌫' ? 'Delete digit' : ch === 'C' ? 'Clear code' : 'Digit ' + ch);
      b.addEventListener('click', function () { A.unlock(); keypadPress(ch); });
      el.kpGrid.appendChild(b);
    });
  })();
  $('kp-clear').addEventListener('click', function () { keypadPress('C'); });
  $('kp-close').addEventListener('click', function () { A.play('click'); closeKeypad(); });

  /* ---------------- symbol dials ---------------- */
  function dialGlyphs() {
    return state.dials.map(function (i) { return D.SIGNS[i].glyph; });
  }
  function renderDials() {
    el.dialRow.innerHTML = '';
    state.dials.forEach(function (signIdx, i) {
      var wrap = document.createElement('div');
      wrap.className = 'dial';
      var ring = document.createElement('button');
      ring.type = 'button';
      ring.className = 'dial-ring' + (state.dialFocus === i ? ' focused' : '');
      ring.setAttribute('aria-label', 'Dial ' + (i + 1) + ', showing ' + D.SIGNS[signIdx].name + '. Click to turn.');
      ring.innerHTML = '<span class="sign">' + D.SIGNS[signIdx].glyph + '</span>';
      ring.addEventListener('click', function () {
        state.dialFocus = i;
        turnDial(i, 1);
      });
      var name = document.createElement('div');
      name.className = 'dial-name';
      name.textContent = D.SIGNS[signIdx].name.toUpperCase();
      var turns = document.createElement('div');
      turns.className = 'dial-turns';
      var prev = document.createElement('button');
      prev.type = 'button'; prev.textContent = '‹';
      prev.setAttribute('aria-label', 'Turn dial ' + (i + 1) + ' back');
      prev.addEventListener('click', function () { state.dialFocus = i; turnDial(i, -1); });
      var next = document.createElement('button');
      next.type = 'button'; next.textContent = '›';
      next.setAttribute('aria-label', 'Turn dial ' + (i + 1) + ' forward');
      next.addEventListener('click', function () { state.dialFocus = i; turnDial(i, 1); });
      turns.appendChild(prev); turns.appendChild(next);
      wrap.appendChild(ring); wrap.appendChild(name); wrap.appendChild(turns);
      el.dialRow.appendChild(wrap);
    });
  }
  function turnDial(i, dir) {
    if (state.cabinetOpen) return;
    var n = D.SIGNS.length;
    state.dials[i] = (state.dials[i] + dir + n) % n;
    A.play('dial');
    bump();
    el.dialFeedback.textContent = 'Dial ' + (i + 1) + ': ' + D.SIGNS[state.dials[i]].name +
      '. The three signs read ' + state.dials.map(function (d) { return D.SIGNS[d].name; }).join(', ') + '.';
    renderDials();
  }
  function openDial() {
    el.dialFeedback.textContent = state.signsRevealed
      ? 'Wave, star, moon — the beam showed them left to right. Turn each dial to its sign, then try the latch.'
      : 'Wave, star, moon, shell, gull, anchor — six signs on every ring, and no order given. The answer is in this room, but not yet lit.';
    renderDials();
    el.dial.hidden = false;
    A.play('click');
    refreshOverlayFlag();
  }
  function closeDial() {
    el.dial.hidden = true;
    refreshOverlayFlag();
  }
  function tryDialLatch() {
    if (state.cabinetOpen) return;
    bump();
    var guess = state.dials.map(function (i) { return D.SIGNS[i].id; });
    var right = guess.every(function (g, i) { return g === D.DIAL_ANSWER[i]; });
    if (right) {
      state.cabinetOpen = true;
      A.play('cabinet');
      el.dialFeedback.textContent = 'Wave, star, moon. The latch lifts with a sound like a sigh.';
      renderDials();
      setTimeout(function () {
        closeDial();
        narrate('Lock three, open.', 'The glass cabinet swings wide. On a hook among the bottles hangs a heavy iron key. Click the cabinet to take it.');
        toast('🔓 Lock 3 of 3 open — the cabinet');
        syncMeters();
      }, 800);
    } else {
      A.play('deny');
      el.dialRow.classList.remove('shake');
      void el.dialRow.offsetWidth;
      el.dialRow.classList.add('shake');
      var correctCount = guess.filter(function (g, i) { return g === D.DIAL_ANSWER[i]; }).length;
      el.dialFeedback.textContent = state.signsRevealed
        ? 'The latch refuses. (' + correctCount + ' of 3 signs sit in their right places.) The beam showed: wave, star, moon.'
        : 'The latch refuses. Guessing among six signs cubed could take all night — find where the room writes the order down.';
      narrate('The cabinet stays shut.', state.signsRevealed
        ? 'Wave, star, moon — left to right, as the beam showed them.'
        : 'Three dials, six signs each. Elias wrote the order somewhere only lamplight can read.');
    }
    syncMeters();
  }
  $('dial-try').addEventListener('click', function () { A.unlock(); tryDialLatch(); });
  $('dial-close').addEventListener('click', function () { A.play('click'); closeDial(); });

  /* ---------------- win / score ---------------- */
  function score() {
    var s = 1000 - Math.floor(state.elapsed / 2) - state.moves * 2 - state.hintsUsed * 75;
    return Math.max(120, s);
  }
  function grade(s) {
    if (s >= 850) return ['S', 'Keeper-grade. Elias himself could not have done it quieter.'];
    if (s >= 700) return ['A', 'A steady hand and a sharp eye. The light is in good care.'];
    if (s >= 540) return ['B', 'Out, with time to spare and only a little dignity lost to the furniture.'];
    if (s >= 380) return ['C', 'Out at last. The gull on the sill pretends it never doubted you.'];
    return ['D', 'Out — eventually. The tide sends its regards.'];
  }
  function winGame() {
    state.doorOpen = true;
    state.won = true;
    state.usedItems.ironKey = true;
    deselect();
    A.play('door');
    setTimeout(function () { A.play('win'); }, 650);
    narrate('The iron key turns like it remembers you.', 'Cold air, wet stone, first grey light. You are out — and the lamp, behind you, is lit.');
    var s = score();
    var g = grade(s);
    el.winStats.innerHTML =
      '<div class="stat"><label>TIME</label><strong>' + fmtTime(state.elapsed) + '</strong></div>' +
      '<div class="stat"><label>MOVES</label><strong>' + state.moves + '</strong></div>' +
      '<div class="stat"><label>HINTS USED</label><strong>' + state.hintsUsed + '</strong></div>' +
      '<div class="stat"><label>LOCKS</label><strong>3 / 3</strong></div>' +
      '<div class="stat"><label>SCORE</label><strong>' + s + '</strong></div>';
    el.winGrade.innerHTML = '<span class="grade-letter">' + g[0] + '</span><br>' + g[1];
    setTimeout(function () {
      el.win.hidden = false;
      refreshOverlayFlag();
    }, 1400);
    syncMeters();
  }

  /* ---------------- start / restart / pause ---------------- */
  function startGame() {
    A.unlock();
    A.startAmbient();
    state.started = true;
    el.intro.hidden = true;
    refreshOverlayFlag();
    narrate('The study door clicks shut behind you.',
      'Rain, a dark lamp, and three locks. Move the mouse — named things can be examined. Start with whatever looks crooked.');
    syncMeters();
  }
  function restart() {
    var keepMuted = A.isMuted();
    state = freshState();
    el.intro.hidden = true;
    el.examine.hidden = true;
    el.keypad.hidden = true;
    el.dial.hidden = true;
    el.pause.hidden = true;
    el.win.hidden = true;
    renderInventory();
    syncMeters();
    startGame();
    if (keepMuted) { /* mute state lives in the audio module; untouched */ }
    narrate('The door clicks shut. Again.',
      'Same room, same rain, same three locks — but now you know where Elias hides things. Or do you?');
    toast('Room reset — good luck, keeper');
  }
  function setPaused(p) {
    if (!state.started || state.won) return;
    state.paused = p;
    el.pause.hidden = !p;
    refreshOverlayFlag();
  }
  $('btn-start').addEventListener('click', startGame);
  $('btn-again').addEventListener('click', restart);
  $('btn-restart').addEventListener('click', function () { if (state.started) restart(); });
  $('btn-restart2').addEventListener('click', restart);
  $('btn-pause').addEventListener('click', function () { setPaused(true); });
  $('btn-resume').addEventListener('click', function () { setPaused(false); });
  $('btn-hint').addEventListener('click', askHint);
  el.btnSound.addEventListener('click', function () {
    A.unlock();
    var muted = A.toggleMute();
    el.btnSound.textContent = muted ? 'Sound off' : 'Sound on';
    el.btnSound.setAttribute('aria-pressed', String(!muted));
    if (!muted) { A.startAmbient(); A.play('click'); }
  });

  /* ---------------- pointer ---------------- */
  function toRoom(evt) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (evt.clientX - rect.left) / rect.width * 1280,
      y: (evt.clientY - rect.top) / rect.height * 720,
      px: (evt.clientX - rect.left) / rect.width * 100,
      py: (evt.clientY - rect.top) / rect.height * 100
    };
  }
  function hotspotAt(x, y) {
    for (var i = 0; i < D.HOTSPOTS.length; i++) {
      var h = D.HOTSPOTS[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }
  function hoverLabel(h) {
    if (!h) return '';
    if (state.selected) {
      return 'Use ' + D.ITEMS[state.selected].name.toLowerCase() + ' on ' + h.label.toLowerCase();
    }
    var labels = {
      painting: state.paintingMoved
        ? (state.brassKeyTaken ? 'Niche behind the painting' : 'Brass key in the niche')
        : 'Seascape painting — crooked',
      drawer: state.drawerOpen ? (state.noteTaken ? 'Open desk drawer' : 'Torn note in the drawer') : 'Desk drawer — locked',
      safe: state.safeOpen ? (state.crankTaken ? 'Open wall safe' : 'Crank inside the safe') : 'Iron wall safe — keypad',
      cabinet: state.cabinetOpen ? (state.ironKeyTaken ? 'Open glass cabinet' : 'Iron key in the cabinet') : 'Glass cabinet — three dials',
      lampMech: state.signsRevealed ? 'Lamp mechanism — beam on the signs' : 'Lamp mechanism — socket empty',
      door: state.doorOpen ? 'The open door' : 'Oak door — locked',
      clock: state.clockSeen ? 'Stopped clock — 8:47' : 'Stopped wall clock'
    };
    return labels[h.id] || h.label;
  }
  canvas.addEventListener('mousemove', function (evt) {
    if (!state.started || state.paused || state.won || anyOverlay()) {
      state.hoverId = null; state.hoverRect = null;
      el.tooltip.hidden = true; canvas.className = '';
      return;
    }
    var p = toRoom(evt);
    var h = hotspotAt(p.x, p.y);
    state.hoverId = h ? h.id : null;
    state.hoverRect = h;
    canvas.className = h ? 'hot' : '';
    if (h) {
      el.tooltip.textContent = hoverLabel(h);
      el.tooltip.style.left = p.px + '%';
      el.tooltip.style.top = p.py + '%';
      el.tooltip.hidden = false;
    } else {
      el.tooltip.hidden = true;
    }
  });
  canvas.addEventListener('mouseleave', function () {
    state.hoverId = null; state.hoverRect = null;
    el.tooltip.hidden = true; canvas.className = '';
  });
  canvas.addEventListener('click', function (evt) {
    var p = toRoom(evt);
    var h = hotspotAt(p.x, p.y);
    if (h) onHotspot(h.id);
  });
  canvas.addEventListener('touchstart', function (evt) {
    if (evt.touches.length !== 1) return;
    var p = toRoom(evt.touches[0]);
    var h = hotspotAt(p.x, p.y);
    if (h) { evt.preventDefault(); onHotspot(h.id); }
  }, { passive: false });

  /* ---------------- keyboard ---------------- */
  document.addEventListener('keydown', function (evt) {
    var key = evt.key;
    if (!el.keypad.hidden) {
      if (/^[0-9]$/.test(key)) { keypadPress(key); evt.preventDefault(); return; }
      if (key === 'Backspace') { keypadPress('⌫'); evt.preventDefault(); return; }
      if (key === 'Escape') { closeKeypad(); return; }
      return;
    }
    if (!el.dial.hidden) {
      if (key === 'Escape') { closeDial(); return; }
      if (key === 'ArrowLeft') { state.dialFocus = (state.dialFocus + 2) % 3; renderDials(); evt.preventDefault(); return; }
      if (key === 'ArrowRight') { state.dialFocus = (state.dialFocus + 1) % 3; renderDials(); evt.preventDefault(); return; }
      if (key === 'ArrowUp') { turnDial(state.dialFocus, 1); evt.preventDefault(); return; }
      if (key === 'ArrowDown') { turnDial(state.dialFocus, -1); evt.preventDefault(); return; }
      if (key === 'Enter') { tryDialLatch(); evt.preventDefault(); return; }
      return;
    }
    if (!el.examine.hidden) {
      if (key === 'Escape') closeExamine();
      if (key === 'Enter' && examineAction) { var fn = examineAction.fn; closeExamine(); fn(); }
      return;
    }
    if (!el.intro.hidden) {
      if (key === 'Enter' || key === ' ') { startGame(); evt.preventDefault(); }
      return;
    }
    if (key === 'Escape') {
      if (state.paused) setPaused(false);
      else if (state.selected) deselect();
      return;
    }
    var lower = key.toLowerCase();
    if (lower === 'h') askHint();
    else if (lower === 'm') el.btnSound.click();
    else if (lower === 'p') setPaused(!state.paused);
    else if (lower === 'r' && state.started && !state.won) restart();
  });

  /* ---------------- clock + render loop ---------------- */
  setInterval(function () {
    if (state.started && !state.paused && !state.won && el.intro.hidden) {
      state.elapsed++;
      syncMeters();
    }
  }, 1000);
  function frame(tms) {
    var dt = Math.min(0.05, (tms - lastFrame) / 1000);
    lastFrame = tms;
    if (!state.paused) animT += dt;
    var view = Object.assign({}, state, { dialGlyphs: dialGlyphs() });
    window.KeeperArt.draw(ctx, view, animT);
    requestAnimationFrame(frame);
  }

  /* ---------------- screenshot staging ----------------
     ?shot=cover|keypad|clue|win stages a real mid-game state so the
     entry screenshots are honest renders of actual play states. */
  function stageShot(name) {
    startGame();
    state.elapsed = 214;
    state.moves = 17;
    state.paintingMoved = true;
    state.brassKeyTaken = true;
    state.drawerOpen = true;
    state.noteTaken = true;
    state.clockSeen = true;
    state.usedItems.brassKey = true;
    give('brassKey'); give('tornNote');
    if (name === 'cover' || name === 'play') {
      narrate('Eight forty-seven. Stopped.',
        'The note says the safe keeps the hour the light died. The clock has been saying it all along, in plain sight.');
    } else if (name === 'keypad') {
      openKeypad();
      state.keypadEntry = '08';
      renderKeypad();
      el.kpFeedback.textContent = 'Hour first, then the minutes. Four figures…';
    } else if (name === 'clue') {
      showExamine('EXAMINE', 'The stopped wall clock', '<span class="big-clock">' + D.CLOCK_TEXT + '</span>',
        'The pendulum hangs still and slightly askew. The hands stopped at eight forty-seven — and the note in your pocket says the safe keeps the hour the light died.\n\nHour first, then the minutes. Four figures. No mercy for a missing nought.',
        null);
    } else if (name === 'win' || name === 'end') {
      state.safeOpen = true; state.crankTaken = true; state.crankFitted = true;
      state.lampOn = true; state.signsRevealed = true;
      state.cabinetOpen = true; state.ironKeyTaken = true;
      state.dials = [0, 1, 2];
      state.elapsed = 486; state.moves = 34; state.hintsUsed = 1; state.hintsLeft = 5;
      give('crank'); give('ironKey');
      winGame();
      /* Show the win card immediately for the still. */
      setTimeout(function () { el.win.hidden = false; refreshOverlayFlag(); }, 60);
    }
    syncMeters();
    renderInventory();
  }

  renderInventory();
  syncMeters();
  refreshOverlayFlag();
  requestAnimationFrame(frame);

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot) {
    if (shot === 'start') { /* intro, as-is */ }
    else stageShot(shot);
  }

  /* Small handle for automated play-testing in a headless browser. */
  window.KeeperGame = {
    state: function () { return state; },
    start: startGame,
    restart: restart,
    clickHotspot: onHotspot,
    selectItem: onInventoryClick,
    keypadPress: keypadPress,
    turnDial: turnDial,
    tryDialLatch: tryDialLatch,
    hint: askHint,
    stage: currentStage,
    locksOpened: locksOpened
  };
})();
