import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

// Build-time graph derived from concept frontmatter (the single source of truth).
// Targets that have no card yet become "ghost" nodes so gaps are visible.
export const GET: APIRoute = async () => {
  const concepts = await getCollection('concepts');
  const humanities = await getCollection('humanities');
  const ids = new Set([...concepts.map((c) => c.id), ...humanities.map((e) => e.id)]);

  type Node = { id: string; title: string; category: string; kind: string; status: string; ghost: boolean };
  const nodes: Node[] = concepts.map((c) => ({
    id: c.id,
    title: c.data.title,
    category: c.data.category,
    kind: c.data.kind,
    status: c.data.status,
    ghost: false,
  }));
  for (const e of humanities) {
    nodes.push({ id: e.id, title: e.data.title, category: e.data.category, kind: e.data.kind, status: e.data.status, ghost: false });
  }

  const edges: { source: string; target: string; type: string; note?: string }[] = [];
  const ghosts = new Set<string>();

  for (const c of [...concepts, ...humanities]) {
    for (const r of c.data.related) {
      edges.push({ source: c.id, target: r.target, type: r.type, ...(r.note ? { note: r.note } : {}) });
      if (!ids.has(r.target)) ghosts.add(r.target);
    }
  }

  for (const g of ghosts) {
    nodes.push({ id: g, title: g, category: '', kind: 'concept', status: 'draft', ghost: true });
  }

  return new Response(JSON.stringify({ nodes, edges }, null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
};
