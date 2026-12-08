// SUNDAY LEAGUE CUP — input: keyboard + mouse, canvas-scaled coordinates.

export function attachInput(state, canvas) {
  const norm = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
    return k === ' ' ? ' ' : k;
  };
  window.addEventListener('keydown', (e) => {
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
    const k = norm(e);
    if (!state.keys[k]) {
      state.keys[k] = true;
      if (state.onKeyDown) state.onKeyDown(k);
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = norm(e);
    state.keys[k] = false;
    if (state.onKeyUp) state.onKeyUp(k);
  });
  window.addEventListener('blur', () => { state.keys = {}; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    state.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.cx = (e.clientX - r.left) * (canvas.width / r.width);
    state.mouse.cy = (e.clientY - r.top) * (canvas.height / r.height);
    state.mouse.down = true;
    state.mouse.clicked = true;
    if (state.onClick) state.onClick(state.mouse.cx, state.mouse.cy);
  });
  window.addEventListener('mouseup', () => { state.mouse.down = false; });
}
