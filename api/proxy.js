export default async function handler(req, res) {
  const target = req.query.url;
  if (!target) return res.status(400).send('pakai ?url=');
  const upstream = await fetch(target, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  res.setHeader('Access-Control-Allow-Origin', '*');
  const type = upstream.headers.get('content-type') || '';
  if (target.includes('.m3u8') || type.includes('mpegurl')) {
    let text = await upstream.text();
    const base = target.substring(0, target.lastIndexOf('/') + 1);
    const origin = 'https://' + req.headers.host + '/api/proxy';
    text = text.split('\n').map(line => {
      line = line.trim();
      if (!line || line.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/, (m, u) => {
          const abs = u.startsWith('http') ? u : base + u;
          return 'URI="' + origin + '?url=' + encodeURIComponent(abs) + '"';
        });
      }
      const abs = line.startsWith('http') ? line : base + line;
      return origin + '?url=' + encodeURIComponent(abs);
    }).join('\n');
    res.setHeader('content-type', 'application/vnd.apple.mpegurl');
    return res.send(text);
  }
  const buf = Buffer.from(await upstream.arrayBuffer());
  if (type) res.setHeader('content-type', type);
  return res.send(buf);
}
