// Vercel serverless function: lets the app read the public Fantasy Premier League data.
// (The FPL website blocks direct requests from a browser, so the app asks this function instead.)
const OK = /^(bootstrap-static|fixtures|entry\/\d+|entry\/\d+\/history|entry\/\d+\/event\/\d+\/picks|entry\/\d+\/transfers|event\/\d+\/live)\/$/;

module.exports = async (req, res) => {
  let p = String((req.query && req.query.p) || '');
  if (p && !p.endsWith('/')) p += '/';
  if (!OK.test(p)) { res.status(400).json({ error: 'path not allowed' }); return; }
  try {
    const r = await fetch('https://fantasy.premierleague.com/api/' + p, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Shakealeg)', 'Accept': 'application/json' }
    });
    const text = await r.text();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    res.status(r.status).send(text);
  } catch (e) {
    res.status(502).json({ error: 'FPL unreachable' });
  }
};
