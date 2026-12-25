import { encode } from 'uqr';
import { t } from './i18n';
import { svgEl } from './svg';
import { el } from './util';

/** Light modules around the code, which scanners need to tell it from what surrounds it. */
const QUIET_ZONE = 4;

/** A link as a QR code. Dark on white in the dark theme too: many scanners can't read it the other way round. */
function qrCode(url: string): SVGElement {
  const { size, data } = encode(url, { ecc: 'M', border: QUIET_ZONE });
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'qr', role: 'img', 'aria-label': t('QR code') });
  svgEl('rect', { width: size, height: size, fill: '#fff' }, svg);
  const d = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  svgEl('path', { d, fill: '#000', 'shape-rendering': 'crispEdges' }, svg);
  return svg;
}

export interface ShareOptions {
  title: string;
  /** What the code is for, said above it. */
  note: string;
  /** Where the QR code leads. */
  url: string;
  /** What the phone's own share menu gets. */
  data: ShareData;
  /** What is copied where there is no share menu. */
  copy: string;
}

/** Opens the share sheet: a QR code for someone nearby, and a button to send the link to anyone else. */
export function openShare({ title, note, url, data, copy }: ShareOptions) {
  const sheet = document.querySelector<HTMLDialogElement>('#share-sheet')!;
  const body = el('div', 'sheet-body');
  const native = !!navigator.share;
  const send = el('button', 'primary wide', t(native ? 'Send…' : 'Copy'));
  send.type = 'button';
  send.addEventListener('click', async () => {
    try {
      if (native) {
        await navigator.share(data);
        sheet.close();
      } else {
        await navigator.clipboard.writeText(copy);
        send.textContent = t('Copied!');
      }
    } catch {
      // Share menu dismissed or clipboard unavailable.
    }
  });
  const close = el('button', 'wide', t('Close'));
  close.type = 'button';
  close.addEventListener('click', () => sheet.close());
  body.append(el('h2', '', title), el('p', 'install-note', note), qrCode(url), send, close);
  sheet.replaceChildren(body);
  sheet.showModal();
}

/** Wires up the menu's "Share with friends" button. */
export function initShare() {
  document.querySelector('#share-btn')!.addEventListener('click', () => {
    const url = location.origin + location.pathname;
    openShare({
      title: t('Share with friends'),
      note: t('Scan the code with another phone’s camera to open the app.'),
      url,
      data: { title: t('Logic Puzzles'), text: t('Play free logic puzzles with me!'), url },
      copy: url,
    });
  });
}
