/**
 * Inline citation markers. RAG answers cite their sources as `[1]`, `[2]`…;
 * this remark plugin turns the markers whose number matches an existing
 * source into `<sup data-cite="n">` nodes, which `Markdown` renders as chips
 * linked to the numbered source list. Anything else (`[7]` with three sources,
 * `[1]` inside code or a link) stays plain text.
 */

// Minimal mdast shapes, so the plugin needs no extra type packages.
interface MdNode {
  type: string;
  value?: string;
  children?: MdNode[];
  data?: { hName?: string; hProperties?: Record<string, unknown>; hChildren?: unknown[] };
}

const MARKER = /\[(\d{1,3})\]/g;

/** Nodes whose text must never become a citation (and can't hold a link). */
const SKIP = new Set(["link", "linkReference", "code", "inlineCode", "html", "definition", "footnoteDefinition"]);

function citationNode(n: number): MdNode {
  return {
    type: "citation",
    data: {
      hName: "sup",
      hProperties: { dataCite: String(n) },
      hChildren: [{ type: "text", value: String(n) }],
    },
  };
}

/** Splits one text value into text and citation nodes, or returns null if nothing matched. */
export function splitCitations(value: string, count: number): MdNode[] | null {
  const out: MdNode[] = [];
  let last = 0;
  let matched = false;
  for (const m of value.matchAll(MARKER)) {
    const n = Number(m[1]);
    if (n < 1 || n > count) continue;
    matched = true;
    if (m.index > last) out.push({ type: "text", value: value.slice(last, m.index) });
    out.push(citationNode(n));
    last = m.index + m[0].length;
  }
  if (!matched) return null;
  if (last < value.length) out.push({ type: "text", value: value.slice(last) });
  return out;
}

function walk(node: MdNode, count: number) {
  if (!node.children || SKIP.has(node.type)) return;
  const next: MdNode[] = [];
  for (const child of node.children) {
    if (child.type === "text" && child.value) {
      const parts = splitCitations(child.value, count);
      if (parts) {
        next.push(...parts);
        continue;
      }
    } else {
      walk(child, count);
    }
    next.push(child);
  }
  node.children = next;
}

/** remark plugin factory: `count` is how many numbered sources the message has. */
export function remarkCitations(count: number) {
  return () => (tree: MdNode) => {
    if (count > 0) walk(tree, count);
  };
}
