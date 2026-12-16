import { h, svgIcon, WAVE_ICON } from './dom';

const STYLE = `
:host { all: initial; position: fixed; left: 16px; bottom: 16px; z-index: 2147483001; }
.toast {
  display: flex; align-items: center; gap: 12px; max-width: 360px;
  padding: 10px 12px 10px 14px; border-radius: 4px;
  background: #1b1b1b; color: #fffaf0; box-shadow: 4px 4px 0 #b3261e;
  font: 500 13px/1.35 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  animation: in .18s ease-out;
}
.msg { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
button {
  all: unset; cursor: pointer; padding: 4px 8px; border-radius: 3px;
  font: 700 11px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: .08em; text-transform: uppercase; color: #ffb4a8;
}
button:hover, button:focus-visible { background: #fffaf0; color: #1b1b1b; }
@keyframes in { from { transform: translateY(8px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .toast { animation: none; } }
`;

let current: HTMLElement | null = null;

/** Shows a short confirmation with an optional action (e.g. Undo). */
export function showToast(message: string, action?: { label: string; run: () => void }): void {
  current?.remove();
  const host = document.createElement('b2bye-toast');
  const shadow = host.attachShadow({ mode: 'open' });
  const close = () => {
    host.remove();
    if (current === host) current = null;
  };
  shadow.append(
    h('style', {}, STYLE),
    h(
      'div',
      { class: 'toast', role: 'status' },
      svgIcon(WAVE_ICON, 16),
      h('span', { class: 'msg' }, message),
      action &&
        h('button', { type: 'button', onclick: () => (action.run(), close()) }, action.label),
    ),
  );
  document.documentElement.append(host);
  current = host;
  setTimeout(close, 6000);
}
