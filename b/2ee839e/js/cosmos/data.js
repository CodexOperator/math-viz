// js/cosmos/data.js — loads the three maps, lazily, in the shape buildGraph() takes. Nothing is fetched until called.
//
//   loadData() -> Promise<{ algebra, algEdges, threads, families, concepts, levels, atlas, functions }>
export async function loadData() {
  const [alg, links, site, atlasMod, fn] = await Promise.all([
    import('../data/algebra/index.js'),
    import('../data/morph-links.js'),
    import('../data/index.js'),
    import('../data/atlas/index.js'),
    import('../data/functions.js'),
  ]);
  const atlas = await atlasMod.loadAll();                    // the 17 fields, each its own file, fetched together
  return {
    algebra: alg.NODES,
    algEdges: alg.EDGES,
    threads: alg.THREADS,
    families: links.ALGEBRA_FAMILIES,
    concepts: [...site.CONCEPTS, ...(site.RH_CONCEPTS || [])],
    levels: [...site.LEVELS, ...(site.RH_LEVELS || [])],
    atlas,
    statuses: atlasMod.STATUSES,
    functions: fn.FUNCTIONS,
  };
}
