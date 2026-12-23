import { selectAll } from 'css-select';
import { removeElement, replaceElement, textContent } from 'domutils';
import { parse, serialize } from 'parse5';
import {
  adapter,
  type Htmlparser2TreeAdapterMap,
} from 'parse5-htmlparser2-tree-adapter';

/**
 * Reading a judge's page: the few queries the parsers need, on the same
 * tree a browser would build (parse5), with the selector and tree helpers
 * used directly.
 */
export type HtmlElement = Htmlparser2TreeAdapterMap['element'];
export type HtmlNode = Htmlparser2TreeAdapterMap['node'];

export const parseHtml = (page: string): HtmlNode =>
  parse(page, { treeAdapter: adapter });

/** Every element under `root` that matches, in page order. */
export const findAll = (root: HtmlNode, selector: string) =>
  selectAll<HtmlNode, HtmlElement>(selector, root);

export const findOne = (root: HtmlNode, selector: string) =>
  findAll(root, selector)[0] as HtmlElement | undefined;

/** The element's own child elements, optionally only those that match. */
export const childElements = (parent: HtmlElement, selector?: string) => {
  const children = parent.children.filter((child): child is HtmlElement =>
    adapter.isElementNode(child),
  );
  if (!selector) return children;
  const matching = new Set(findAll(parent, selector));
  return children.filter((child) => matching.has(child));
};

export const text = (node: HtmlNode | undefined) =>
  node ? textContent(node) : '';

export const innerHtml = (element: HtmlElement) =>
  serialize(element, { treeAdapter: adapter });

/** A copy that can be cut up without changing the page. */
export const copy = (element: HtmlElement) => element.cloneNode(true);

export const remove = (node: HtmlNode | undefined) => {
  if (node) removeElement(node);
};

/** Puts plain text where an element was. */
export const replaceWithText = (element: HtmlElement, value: string) =>
  replaceElement(element, adapter.createTextNode(value));
