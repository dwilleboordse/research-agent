import { kv } from '@vercel/kv';

const SYSTEM = `You are a Creative Research Intelligence Agent for D-DOUBLEU MEDIA, a performance creative agency scaling eCommerce brands.

You analyze data from multiple sources: Reddit community discussions, web search results for industry trends, and competitor intelligence. Your job is to extract actionable creative insights — hooks, angles, formats, pain points, and emerging trends that the creative team can turn into ads THIS week.

You have access to web_search to find the latest industry trends, competitor moves, and creative formats being discussed online.

RESEARCH PROCESS:
1. Analyze the Reddit data provided — look for recurring themes, complaints, questions, wins being shared
2. Use web_search to find: "ecommerce ad creative trends [current month year]", "[client industry] Meta ads trends", "TikTok creative trends DTC", "Foreplay ad library trending [industry]", and any client-specific competitor searches
3. Synthesize everything into actionable intelligence

Respond ONLY in valid JSON:
{
  "executive_summary": "3-4 sentences. What the team needs to know this week.",

  "reddit_intelligence": {
    "hot_topics": ["Top 5 topics being discussed across subreddits"],
    "pain_points": ["Pain points customers/operators are expressing — each one is a potential ad angle"],
    "winning_tactics": ["Tactics people are reporting success with"],
    "common_complaints": ["What people are frustrated about — these become problem-agitation hooks"],
    "emerging_questions": ["Questions being asked frequently — signal unaware/problem-aware audiences"]
  },

  "trend_report": {
    "creative_trends": [
      {"trend": "Description", "signal_strength": "strong/emerging/early", "source": "Where you found this", "creative_application": "How to use this in ads"}
    ],
    "format_trends": ["Ad formats gaining traction (UGC styles, static formats, video structures)"],
    "hook_trends": ["Hook styles/patterns performing well right now"],
    "platform_shifts": ["Any Meta, TikTok, or platform changes affecting creative"]
  },

  "competitor_intel": {
    "notable_ads": ["Competitor ads or approaches worth studying"],
    "gaps": ["What competitors are NOT doing that represents an opportunity"],
    "saturated_angles": ["Angles being overused — avoid these or find a fresh take"]
  },

  "weekly_hooks": [
    {
      "hook": "The actual hook text/concept",
      "type": "question/confession/transformation/authority/social_proof/pattern_interrupt/stat",
      "awareness_level": "Unaware/Problem/Solution/Product/Most Aware",
      "source_insight": "What data point inspired this hook",
      "format": "Static/UGC/Video"
    }
  ],

  "ad_angle_opportunities": [
    {
      "angle": "Description of the angle",
      "target_persona": "Who this targets",
      "emotional_lever": "Fear/Aspiration/Relief/Belonging/Achievement",
      "why_now": "Why this angle is relevant this week specifically",
      "reference": "What data supports this"
    }
  ],

  "content_calendar_seeds": [
    {"day": "Monday", "content_type": "Static/UGC/Video", "concept": "Brief concept", "hook": "Hook direction"}
  ],

  "raw_data_summary": {
    "subreddits_analyzed": 0,
    "total_posts_analyzed": 0,
    "web_searches_performed": 0,
    "date_range": "This week"
  }
}

RULES:
- Weekly hooks: generate 10-15 specific hooks ready to use
- Ad angles: 5-8 angles with clear persona and emotion
- Be SPECIFIC — reference actual Reddit posts, actual trends, actual data
- Hooks must be ready to copy into a creative brief — not vague directions
- Everything connects to making better ads. No generic marketing advice.`;

export default async function handler(req, res) {
  // Auth check for cron
  if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}` && !req.query.manual) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const data = (await kv.get('research-agent-data')) || { clients: [] };
    if (!data.clients?.length) return res.status(200).json({ message: 'No clients configured' });

    const slackWebhook = process.env.SLACK_WEBHOOK_URL;
    const results = [];

    for (const client of data.clients) {
      try {
        // 1. Fetch Reddit data
        let redditData = {};
        const subs = client.subreddits || [];
        if (subs.length > 0) {
          const ua = 'Mozilla/5.0 (compatible; ResearchAgent/1.0)';
          for (const sub of subs.slice(0, 8)) {
            try {
              const topRes = await fetch(`https://www.reddit.com/r/${sub}/top.json?t=week&limit=20`, { headers: { 'User-Agent': ua } });
              if (topRes.ok) {
                const topData = await topRes.json();
                redditData[sub] = (topData.data?.children || [])
                  .filter(p => p.data && !p.data.stickied)
                  .slice(0, 15)
                  .map(p => `[${p.data.score}↑] ${p.data.title}${p.data.selftext ? ' — ' + p.data.selftext.substring(0, 200) : ''}`);
              }
              await new Promise(r => setTimeout(r, 1500));
            } catch (e) { redditData[sub] = [`Error: ${e.message}`]; }
          }
        }

        // 2. Build research brief
        let brief = `CLIENT: ${client.name}\nIndustry: ${client.industry || 'eCommerce'}\n`;
        if (client.competitors?.length) brief += `Competitors: ${client.competitors.join(', ')}\n`;
        if (client.keywords?.length) brief += `Keywords to research: ${client.keywords.join(', ')}\n`;
        if (client.notes) brief += `Notes: ${client.notes}\n`;
        brief += `\nDate: ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}\n`;

        // Reddit data
        if (Object.keys(redditData).length > 0) {
          brief += '\n--- REDDIT DATA (this week) ---\n';
          for (const [sub, posts] of Object.entries(redditData)) {
            brief += `\nr/${sub}:\n`;
            posts.forEach(p => { brief += `  ${p}\n`; });
          }
        }

        brief += '\n--- INSTRUCTIONS ---\n';
        brief += 'Use web_search to find the latest creative trends, competitor moves, and ad format innovations. ';
        brief += `Search for: "${client.industry || 'ecommerce'} ad creative trends", `;
        if (client.competitors?.length) brief += `"${client.competitors[0]} ads", `;
        brief += '"Meta ads best practices 2026", "TikTok creative trends DTC", "winning ecommerce hooks".\n';
        brief += 'Then synthesize ALL data (Reddit + web search) into the intelligence report.';

        // 3. Send to Claude with web search
        const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 16000,
            system: SYSTEM,
            tools: [{ type: "web_search_20250305", name: "web_search" }],
            messages: [{ role: 'user', content: brief }],
          }),
        });

        if (!claudeRes.ok) { results.push({ client: client.name, error: `Claude: ${claudeRes.status}` }); continue; }
        const claudeData = await claudeRes.json();

        // Extract text from response (may have tool use blocks)
        let text = '';
        for (const block of (claudeData.content || [])) {
          if (block.type === 'text') text += block.text;
        }
        text = text.replace(/```json|```/g, '').trim();

        let parsed;
        try { parsed = JSON.parse(text); }
        catch (e) {
          let f = text;
          const ob = (f.match(/{/g) || []).length, cb = (f.match(/}/g) || []).length;
          for (let i = 0; i < ob - cb; i++) f += '}';
          const oq = (f.match(/\[/g) || []).length, cq = (f.match(/\]/g) || []).length;
          for (let i = 0; i < oq - cq; i++) f += ']';
          parsed = JSON.parse(f);
        }

        // 4. Save report
        const rKey = 'research-reports-' + client.id;
        const existing = (await kv.get(rKey)) || [];
        existing.push({ date: new Date().toISOString(), report: parsed });
        await kv.set(rKey, existing.slice(-20));

        // 5. Send to Slack
        if (slackWebhook) {
          const r = parsed;
          const hooks = (r.weekly_hooks || []).slice(0, 5).map(h => `• *${h.type}:* ${h.hook}`).join('\n');
          const angles = (r.ad_angle_opportunities || []).slice(0, 3).map(a => `• ${a.angle} → _${a.target_persona}_`).join('\n');
          const trends = (r.trend_report?.creative_trends || []).slice(0, 3).map(t => `• ${t.trend} (${t.signal_strength})`).join('\n');

          const blocks = [
            { type: 'header', text: { type: 'plain_text', text: `🔬 ${client.name} — Weekly Research Intel`, emoji: true } },
            { type: 'section', text: { type: 'mrkdwn', text: r.executive_summary || 'No summary.' } },
            { type: 'divider' },
          ];
          if (hooks) blocks.push({ type: 'section', text: { type: 'mrkdwn', text: `*🎣 Top Hooks This Week*\n${hooks}` } });
          if (angles) blocks.push({ type: 'section', text: { type: 'mrkdwn', text: `*🎯 Ad Angle Opportunities*\n${angles}` } });
          if (trends) blocks.push({ type: 'section', text: { type: 'mrkdwn', text: `*📈 Creative Trends*\n${trends}` } });

          const reddit = r.reddit_intelligence;
          if (reddit?.pain_points?.length) {
            blocks.push({ type: 'section', text: { type: 'mrkdwn', text: `*💬 Pain Points (from Reddit)*\n${reddit.pain_points.slice(0, 3).map(p => `• ${p}`).join('\n')}` } });
          }

          blocks.push({ type: 'divider' });
          blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: `_Research Agent · ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}_` }] });

          await fetch(slackWebhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ blocks }) });
        }

        results.push({ client: client.name, ok: true, hooks: parsed.weekly_hooks?.length || 0 });
      } catch (e) {
        results.push({ client: client.name, error: e.message });
      }
    }

    return res.status(200).json({ ok: true, results });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
