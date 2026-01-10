export const normalizeKey = (s?: string) => {
  if (!s) return '';
  return String(s).toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
};

export const findStandingForRace = (standings: any[], race: { championship?: string; category?: string } | null) => {
  if (!Array.isArray(standings) || !race) return null;
  const champKey = normalizeKey(race.championship || '');
  const catKey = normalizeKey(race.category || '');

  // 1) exact championship match
  if (champKey) {
    const exact = standings.find(s => normalizeKey(s.category) === champKey);
    if (exact) return exact;
  }

  // 2) exact category match
  if (catKey) {
    const exactCat = standings.find(s => normalizeKey(s.category) === catKey);
    if (exactCat) return exactCat;
  }

  // 3) substring matches but only for longer tokens (avoid 'gt' false-positives)
  for (const s of standings) {
    const sKey = normalizeKey(s.category || '');
    if (champKey && champKey.length >= 4 && sKey.includes(champKey)) return s;
    if (catKey && catKey.length >= 3 && sKey.includes(catKey)) return s;
  }

  // 4) special-case endurance: if race indicates endurance, prefer any standings entry with 'endurance'
  if (champKey.includes('endurance') || catKey.includes('endurance')) {
    const end = standings.find(s => normalizeKey(s.category).includes('endurance'));
    if (end) return end;
  }

  return null;
};

export default findStandingForRace;
