/**
 * Window Drag + Snap Layouts + Edge Resizing (Feature 6)
 * - Right (e), Bottom (s), Bottom-Right (se) resize handles
 * - Min width / min height enforcement
 * - Left / Right 50% snap preview ghost when dragged to screen edges
 * - Always respects 36px taskbar height
 */

const TASKBAR_H = 36;
const SNAP_EDGE_PX = 32;

function getOrCreateSnapGhost(screen) {
  let ghost = screen.querySelector('.win11-snap-ghost');
  if (!ghost) {
    ghost = document.createElement('div');
    ghost.className = 'win11-snap-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    screen.appendChild(ghost);
  }
  return ghost;
}

function saveRestoreRect(winEl) {
  if (winEl.classList.contains('maximized') || winEl.classList.contains('snapped-left') || winEl.classList.contains('snapped-right')) {
    return;
  }
  winEl.dataset.restoreLeft = `${winEl.offsetLeft}`;
  winEl.dataset.restoreTop = `${winEl.offsetTop}`;
  winEl.dataset.restoreWidth = `${winEl.offsetWidth}`;
  winEl.dataset.restoreHeight = `${winEl.offsetHeight}`;
}

export function clearSnapState(winEl) {
  winEl.classList.remove('snapped-left', 'snapped-right');
}

export function toggleMaximizeWindow(winEl) {
  if (winEl.classList.contains('maximized')) {
    winEl.classList.remove('maximized');
    if (winEl.dataset.restoreWidth) {
      winEl.style.left = `${winEl.dataset.restoreLeft || 24}px`;
      winEl.style.top = `${winEl.dataset.restoreTop || 20}px`;
      winEl.style.width = `${winEl.dataset.restoreWidth}px`;
      winEl.style.height = `${winEl.dataset.restoreHeight}px`;
    }
  } else {
    saveRestoreRect(winEl);
    clearSnapState(winEl);
    winEl.classList.add('maximized');
  }
}

// Where a window was before a small desk pushed it: { home, clamped }
const pushed = new WeakMap();
const readBox = (win) => ['left', 'top', 'width', 'height'].map(k => win.style[k]);
const writeBox = (win, box) => ['left', 'top', 'width', 'height'].forEach((k, i) => { win.style[k] = box[i]; });

/** Shrinks and moves floating windows so they stay reachable after a resize,
 *  and puts them back once there is room again. */
export function keepWindowsInside(screen) {
  const maxW = screen.clientWidth;
  const maxH = screen.clientHeight - TASKBAR_H;
  screen.querySelectorAll('.win11-window').forEach((win) => {
    if (win.matches('.maximized, .snapped-left, .snapped-right') || !win.offsetWidth) return;
    const before = pushed.get(win);
    if (before && before.clamped === readBox(win).join()) writeBox(win, before.home);
    const home = readBox(win);
    if (win.offsetWidth > maxW) win.style.width = `${maxW}px`;
    if (win.offsetHeight > maxH) win.style.height = `${maxH}px`;
    win.style.left = `${Math.max(0, Math.min(maxW - win.offsetWidth, win.offsetLeft))}px`;
    win.style.top = `${Math.max(0, Math.min(maxH - win.offsetHeight, win.offsetTop))}px`;
    pushed.set(win, { home, clamped: readBox(win).join() });
  });
}

export function attachWindowDragAndSnap(winEl, handle, screen, onFocus) {
  let dragging = false;
  let sx = 0, sy = 0, sl = 0, st = 0;
  let snapSide = null; // 'left' | 'right' | null
  let ghost = null;

  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('button, a, input, select, textarea')) return;

    dragging = true;
    sx = e.clientX;
    sy = e.clientY;
    sl = winEl.offsetLeft;
    st = winEl.offsetTop;
    snapSide = null;

    if (typeof onFocus === 'function') onFocus();
    ghost = getOrCreateSnapGhost(screen);
    handle.setPointerCapture(e.pointerId);
  });

  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;

    if (Math.hypot(dx, dy) < 3) return;

    // Unsnap / unmaximize smoothly on drag
    if (winEl.classList.contains('maximized') || winEl.classList.contains('snapped-left') || winEl.classList.contains('snapped-right')) {
      const rw = parseFloat(winEl.dataset.restoreWidth) || Math.min(540, screen.clientWidth - 40);
      const rh = parseFloat(winEl.dataset.restoreHeight) || Math.min(360, screen.clientHeight - 80);
      const screenRect = screen.getBoundingClientRect();
      winEl.classList.remove('maximized', 'snapped-left', 'snapped-right');
      winEl.style.width = `${rw}px`;
      winEl.style.height = `${rh}px`;
      sl = Math.max(0, Math.min(screen.clientWidth - rw, (e.clientX - screenRect.left) - rw / 2));
      st = Math.max(0, (e.clientY - screenRect.top) - 16);
      sx = e.clientX;
      sy = e.clientY;
    }

    const screenRect = screen.getBoundingClientRect();
    const maxW = Math.max(120, screen.clientWidth);
    const maxH = Math.max(80, screen.clientHeight - TASKBAR_H);
    const nx = Math.max(-winEl.offsetWidth + 100, Math.min(maxW - 80, sl + (e.clientX - sx)));
    const ny = Math.max(0, Math.min(maxH - 36, st + (e.clientY - sy)));
    winEl.style.left = `${nx}px`;
    winEl.style.top = `${ny}px`;

    // Detect edge snap on desktop viewports wide enough for side-by-side windows
    const relX = e.clientX - screenRect.left;
    const canSnap = screen.clientWidth >= 560 && !winEl.classList.contains('no-snap');
    if (canSnap && relX <= SNAP_EDGE_PX) {
      snapSide = 'left';
      ghost.classList.remove('right');
      ghost.classList.add('active', 'left');
    } else if (canSnap && relX >= screenRect.width - SNAP_EDGE_PX) {
      snapSide = 'right';
      ghost.classList.remove('left');
      ghost.classList.add('active', 'right');
    } else {
      snapSide = null;
      ghost.classList.remove('active', 'left', 'right');
    }
  });

  function finishDrag() {
    if (!dragging) return;
    dragging = false;
    if (ghost) ghost.classList.remove('active', 'left', 'right');

    if (snapSide) {
      saveRestoreRect(winEl);
      winEl.classList.remove('maximized', 'snapped-left', 'snapped-right');
      winEl.classList.add(snapSide === 'left' ? 'snapped-left' : 'snapped-right');
    }
    snapSide = null;
  }

  handle.addEventListener('pointerup', finishDrag);
  handle.addEventListener('pointercancel', finishDrag);
}

export function attachWindowResize(winEl, screen, opts = {}) {
  const minW = opts.minWidth || 280;
  const minH = opts.minHeight || 200;

  const dirs = ['e', 's', 'se'];
  dirs.forEach(dir => {
    const resizer = document.createElement('div');
    resizer.className = `win11-resize-handle win11-resize-${dir}`;
    resizer.dataset.resizeDir = dir;
    resizer.setAttribute('aria-hidden', 'true');
    winEl.appendChild(resizer);

    let resizing = false;
    let sx = 0, sy = 0, sw = 0, sh = 0;

    resizer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (winEl.classList.contains('maximized')) return;
      e.preventDefault();
      e.stopPropagation();
      resizing = true;
      sx = e.clientX;
      sy = e.clientY;
      sw = winEl.offsetWidth;
      sh = winEl.offsetHeight;
      if (winEl.classList.contains('snapped-left') || winEl.classList.contains('snapped-right')) {
        const curL = winEl.offsetLeft;
        const curT = winEl.offsetTop;
        winEl.classList.remove('snapped-left', 'snapped-right');
        winEl.style.left = `${curL}px`;
        winEl.style.top = `${curT}px`;
        winEl.style.width = `${sw}px`;
        winEl.style.height = `${sh}px`;
      }
      resizer.setPointerCapture(e.pointerId);
    });

    resizer.addEventListener('pointermove', (e) => {
      if (!resizing) return;
      const maxW = Math.max(minW, screen.clientWidth - winEl.offsetLeft);
      const maxH = Math.max(minH, screen.clientHeight - TASKBAR_H - winEl.offsetTop);

      if (dir === 'e' || dir === 'se') {
        const nw = Math.max(minW, Math.min(maxW, sw + (e.clientX - sx)));
        winEl.style.width = `${nw}px`;
      }
      if (dir === 's' || dir === 'se') {
        const nh = Math.max(minH, Math.min(maxH, sh + (e.clientY - sy)));
        winEl.style.height = `${nh}px`;
      }
      saveRestoreRect(winEl);
    });

    const endResize = () => { resizing = false; };
    resizer.addEventListener('pointerup', endResize);
    resizer.addEventListener('pointercancel', endResize);
  });
}
