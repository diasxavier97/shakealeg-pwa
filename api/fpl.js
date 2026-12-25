export default async function handler(req, res) {
  const id = (req.query.id || '').toString().trim();
  if (!id || !/^\d+$/.test(id)) {
    return res.status(400).json({ error: 'Valid numeric FPL manager ID is required.' });
  }

  const headers = {
    'User-Agent': 'Mozilla/5.0 (compatible; ShakealegPWA/1.0)',
    'Accept': 'application/json'
  };

  try {
    const [bootRes, entryRes, histRes] = await Promise.all([
      fetch('https://fantasy.premierleague.com/api/bootstrap-static/', { headers }),
      fetch(`https://fantasy.premierleague.com/api/entry/${id}/`, { headers }),
      fetch(`https://fantasy.premierleague.com/api/entry/${id}/history/`, { headers })
    ]);

    if (!bootRes.ok || !entryRes.ok || !histRes.ok) {
      return res.status(502).json({ error: 'FPL API returned an error or rate limit.' });
    }

    const [boot, entry, hist] = await Promise.all([
      bootRes.json(),
      entryRes.json(),
      histRes.json()
    ]);

    const players = Object.fromEntries((boot.elements || []).map(p => [p.id, p.web_name]));
    const currentGw = (boot.events || []).find(e => e.is_current)?.id
      || (boot.events || []).find(e => e.is_next)?.id
      || 17;

    const picksRes = await fetch(`https://fantasy.premierleague.com/api/entry/${id}/event/${currentGw}/picks/`, { headers });
    const picks = picksRes.ok ? await picksRes.json() : { picks: [], active_chip: null };

    const lineup = (picks.picks || []).map(pk => {
      const name = players[pk.element] || pk.element;
      return `${name}${pk.is_captain ? ' (C)' : pk.is_vice_captain ? ' (VC)' : ''}`;
    });

    const lastGw = (hist.current || []).slice(-1)[0];
    const chipsUsed = (hist.chips || []).map(c => `${c.name} (GW${c.event})`).join(', ') || 'None';
    const bank = entry.last_deadline_bank != null ? `£${(entry.last_deadline_bank / 10).toFixed(1)}m` : 'N/A';

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.status(200).json({
      manager: `${entry.player_first_name || ''} ${entry.player_last_name || ''}`.trim(),
      teamName: entry.name || 'Shakealeg',
      currentGw,
      activeChip: picks.active_chip || 'none',
      lastGwPoints: lastGw ? lastGw.points : 'N/A',
      overallPoints: entry.summary_overall_points ?? 'N/A',
      overallRank: entry.summary_overall_rank ?? 'N/A',
      bank,
      chipsUsed,
      lineup
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server failed to reach FPL API.' });
  }
}
