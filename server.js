const express = require('express');
const path = require('path');
const { Client, GatewayIntentBits, Events } = require('discord.js');

const { DISCORD_TOKEN, CHANNEL_ID, PORT = 3000 } = process.env;
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });
let updates = [], online = false;

async function sync() {
  try {
    const channel = await client.channels.fetch(CHANNEL_ID);
    const msgs = await channel.messages.fetch({ limit: 30, cache: false });
    updates = [...msgs.values()]
      .filter(m => !m.system && (m.content || m.attachments.size))
      .sort((a, b) => b.createdTimestamp - a.createdTimestamp)
      .map(m => ({
        author: m.member?.displayName || m.author.displayName,
        text: m.cleanContent,
        time: m.createdTimestamp,
        images: [...m.attachments.values()].filter(a => a.contentType?.startsWith('image/')).map(a => a.url)
      }));
    online = true;
  } catch (e) { online = false; console.error('Gagal ambil pesan:', e.message); }
}

client.once(Events.ClientReady, () => { console.log('Bot online:', client.user.tag); sync(); setInterval(sync, 30 * 60 * 1000); });
for (const ev of [Events.MessageCreate, Events.MessageUpdate, Events.MessageDelete])
  client.on(ev, (a, b) => { if ((b || a).channelId === CHANNEL_ID) sync(); });

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.get('/api/updates', (req, res) => res.json({ online, updates }));
app.listen(PORT, () => console.log('Website jalan di port ' + PORT));
client.login(DISCORD_TOKEN).catch(e => console.error('Login bot gagal:', e.message));
