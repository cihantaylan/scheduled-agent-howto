// Salt okunur toplayıcı: kaynağı süzer, ajanın işleyeceği kısa JSON'u üretir.
// Çıkış kodu: 0 tamam, 1 hata, 2 platform engeli.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const t = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (t[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head = [], ...body] = rows.filter((r) => r.some(Boolean));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1)}…`);
const localDate = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

export function buildInput(source, tracking, config) {
  const today = source.today ?? localDate(new Date());
  const cutoff = new Date(`${today}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - config.windowDays);
  const recent = (x) => x.date >= cutoff.toISOString().slice(0, 10);
  const warnings = [];
  const sent = (url, type) => tracking.filter((r) => r.profileUrl === url && r.type === type);
  const skipListed = (url) => (config.skipProfiles.includes(url) ? 'atlama listesinde' : null);
  const withSkip = (person, reason) => (reason ? { ...person, skip: true, skipReason: reason } : person);

  let unanswered = null;
  if (Array.isArray(source.conversations)) {
    unanswered = source.conversations
      .filter((c) => recent(c) && c.messages.at(-1)?.from === 'them')
      .map((c) => {
        // Kayıtta olmayan bir mesajım varsa konuşmayı elle yürütüyorum demektir.
        const logged = new Set(sent(c.profileUrl, 'message').map((r) => norm(r.text)));
        const manual = c.messages.some((m) => m.from === 'me' && !logged.has(norm(m.text)));
        return withSkip({
          name: c.name, profileUrl: c.profileUrl, date: c.date,
          lastMessage: clip(c.messages.at(-1).text, 400),
          context: c.messages.slice(-4, -1).map((m) => `${m.from}: ${clip(m.text, 200)}`),
        }, skipListed(c.profileUrl) ?? (manual ? 'elle yürütülen konuşma' : null));
      });
  } else warnings.push('conversations okunamadı');

  let accepted = null;
  if (Array.isArray(source.connections)) {
    accepted = source.connections
      .filter((c) => recent(c) && sent(c.profileUrl, 'invite').length && !sent(c.profileUrl, 'message').length)
      .map((c) => withSkip({ ...c }, skipListed(c.profileUrl)));
  } else warnings.push('connections okunamadı');

  // Sayılamıyorsa hak sıfırdır.
  let invitesLeft = 0;
  if (Number.isInteger(source.sentToday)) invitesLeft = Math.max(0, config.dailyInviteLimit - source.sentToday);
  else warnings.push('sentToday okunamadı, davet hakkı 0 sayıldı');

  return { date: today, unanswered, accepted, invitesLeft, warnings };
}

function main() {
  const configPath = path.resolve(process.argv[2] ?? 'config.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const at = (p) => path.resolve(path.dirname(configPath), p);
  const source = JSON.parse(fs.readFileSync(at(config.sourceFile), 'utf8'));
  if (source.blocked) { console.error(`engel: ${source.blocked}`); return 2; }
  const input = buildInput(source, parseCsv(fs.readFileSync(at(config.trackingFile), 'utf8')), config);
  fs.mkdirSync(at(config.outDir), { recursive: true });
  fs.writeFileSync(path.join(at(config.outDir), 'input.json'), JSON.stringify(input, null, 2));
  console.log(`toplandı: cevapsız=${input.unanswered?.length ?? 'null'} kabul=${input.accepted?.length ?? 'null'} hak=${input.invitesLeft}`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try { process.exitCode = main(); } catch (e) { console.error(`hata: ${e.message}`); process.exitCode = 1; }
}
