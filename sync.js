const fs = require('fs');
const { DISCORD_TOKEN, CHANNEL_ID } = process.env;

async function main() {
  const res = await fetch(`https://discord.com/api/v10/channels/${CHANNEL_ID}/messages?limit=30`, {
    headers: { Authorization: `Bot ${DISCORD_TOKEN}` }
  });
  if (!res.ok) throw new Error(`Discord error ${res.status}`);
  const updates = (await res.json())
    .filter(m => [0, 19].includes(m.type) && (m.content || m.attachments.length))
    .map(m => ({
      author: m.author.global_name || m.author.username,
      text: m.content
        .replace(/<@!?(\d+)>/g, (_, id) => '@' + (m.mentions.find(u => u.id === id)?.username || 'member'))
        .replace(/<@&\d+>/g, '@role')
        .replace(/<#\d+>/g, '#channel'),
      time: Date.parse(m.timestamp),
      images: m.attachments.filter(a => a.content_type?.startsWith('image/')).map(a => a.url)
    }));
  fs.writeFileSync('public/updates.json', JSON.stringify({ online: true, updates }));
}
main().catch(e => { console.error(e.message); process.exit(1); });
