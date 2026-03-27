// Fetches top posts from Reddit subreddits (public JSON API, no auth needed)
// Each subreddit: /r/{name}/top.json?t=week&limit=25

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const { subreddits } = req.body;
  if (!subreddits || !subreddits.length) return res.status(400).json({ error: 'subreddits required' });

  const results = {};
  const ua = 'Mozilla/5.0 (compatible; ResearchAgent/1.0)';

  for (const sub of subreddits.slice(0, 10)) {
    try {
      // Top posts this week
      const topRes = await fetch(`https://www.reddit.com/r/${sub}/top.json?t=week&limit=20`, {
        headers: { 'User-Agent': ua }
      });
      if (!topRes.ok) { results[sub] = { error: `HTTP ${topRes.status}` }; continue; }
      const topData = await topRes.json();

      // Hot posts
      const hotRes = await fetch(`https://www.reddit.com/r/${sub}/hot.json?limit=15`, {
        headers: { 'User-Agent': ua }
      });
      const hotData = hotRes.ok ? await hotRes.json() : null;

      const extractPosts = (data) => {
        if (!data?.data?.children) return [];
        return data.data.children
          .filter(p => p.data && !p.data.stickied)
          .map(p => ({
            title: p.data.title,
            selftext: (p.data.selftext || '').substring(0, 500),
            score: p.data.score,
            comments: p.data.num_comments,
            author: p.data.author,
            url: p.data.url,
            permalink: `https://reddit.com${p.data.permalink}`,
            created: new Date(p.data.created_utc * 1000).toISOString(),
            flair: p.data.link_flair_text || '',
          }));
      };

      results[sub] = {
        top: extractPosts(topData),
        hot: extractPosts(hotData),
      };

      // Rate limit: wait between subreddits
      await new Promise(r => setTimeout(r, 1500));
    } catch (e) {
      results[sub] = { error: e.message };
    }
  }

  return res.status(200).json({ results });
}
