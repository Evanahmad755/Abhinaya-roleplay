const fs = require('fs');
const { DISCORD_TOKEN, CHANNEL_ID, ANNOUNCE_CHANNEL_ID } = process.env;

async function grab(id) {
  const res = await fetch(`https://discord.com/api/v10/channels/${id}/messages?limit=50`, {
    headers: { Authorization: `Bot ${DISCORD_TOKEN}` }
  });
  if (!res.ok) throw new Error(`Discord error ${res.status} (channel ${id})`);
  return (await res.json())
    .filter(m => [0, 19].includes(m.type) && (m.content || m.attachments.length))
    .map(m => {
      let text = m.content
        .replace(/<@!?(\d+)>/g, (_, uid) => '@' + (m.mentions.find(u => u.id === uid)?.username || 'member'))
        .replace(/<@&\d+>/g, '@role')
        .replace(/<#\d+>/g, '#channel');
      let category = 'Umum';
      const t = text.match(/^\s*\[([^\]\n]{1,24})\]\s*/);
      if (t) { category = t[1].trim(); text = text.slice(t[0].length); }
      return {
        author: m.author.global_name || m.author.username,
        text, category,
        time: Date.parse(m.timestamp),
        images: m.attachments.filter(a => a.content_type?.startsWith('image/')).map(a => a.url)
      };
    });
}

async function main() {
  const out = { online: true, updates: await grab(CHANNEL_ID), announcements: [] };
  if (ANNOUNCE_CHANNEL_ID) out.announcements = await grab(ANNOUNCE_CHANNEL_ID);
  fs.writeFileSync('public/updates.json', JSON.stringify(out));
}
main().catch(e => { console.error(e.message); process.exit(1); });
