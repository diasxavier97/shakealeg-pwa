// Vercel serverless function: fetches recent headlines for the app's news tabs.
const Q = {
  arsenal: 'Arsenal FC when:7d',
  fpl: '"Fantasy Premier League" OR FPL when:7d'
};
const dec = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/<[^>]+>/g, '').trim();
const tag = (x, t) => { const m = x.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>')); return m ? dec(m[1]) : ''; };

module.exports = async (req, res) => {
  const k = String((req.query && req.query.k) || '');
  if (!Q[k]) { res.status(400).json({ error: 'unknown topic' }); return; }
  let q = Q[k];
  const gw = parseInt(req.query && req.query.gw, 10);
  // FPL headlines are searched for the UPCOMING gameweek, so you never read last week's tips
  if (k === 'fpl' && gw >= 1 && gw <= 38) q = `FPL ("Gameweek ${gw}" OR "GW${gw}" OR "GW ${gw}") when:7d`;
  try {
    const url = 'https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&hl=en-GB&gl=GB&ceid=GB:en';
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Shakealeg)' } });
    if (!r.ok) throw new Error('feed ' + r.status);
    const xml = await r.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => {
      const x = m[1];
      let title = tag(x, 'title'), source = tag(x, 'source');
      if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
      return { title, link: tag(x, 'link'), source, date: new Date(tag(x, 'pubDate')).toISOString() };
    }).filter(i => i.title && /^https?:\/\//.test(i.link) && i.date !== 'Invalid Date')
      .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 25);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1800');
    res.status(200).json({ items });
  } catch (e) {
    res.status(502).json({ error: 'News unavailable' });
  }
};
