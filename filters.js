export function filterProviders(providers, query) {
  const q = query.toLowerCase().trim();
  if (!q) return providers;
  return providers.filter(p => {
    const haystack = `${p.name} ${p.id} ${p.note} ${p.auth} ${(p.freeModels || []).join(' ')} ${p.freeTier || ''}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function filterModels(models, { category = 'all', query = '' } = {}) {
  const q = query.toLowerCase().trim();
  return models.filter(m => {
    if (category !== 'all' && m.category !== category) return false;
    if (!q) return true;
    const haystack = `${m.name} ${m.provider} ${m.note} ${m.category} ${m.run || ''}`.toLowerCase();
    return haystack.includes(q);
  });
}
