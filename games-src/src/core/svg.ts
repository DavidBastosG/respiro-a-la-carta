const NS = 'http://www.w3.org/2000/svg';

export type SvgAttrs = Record<string, string | number>;

/** Makes an SVG element with these attributes, and adds it to `parent` when there is one. */
export function svgEl(tag: string, attrs: SvgAttrs = {}, parent?: Element, text?: string): SVGElement {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text !== undefined) node.textContent = text;
  parent?.append(node);
  return node;
}
