// Modelsiz deneme: istemdeki GİRDİ'yi okur, her kişi için yer tutucu taslak basar.
const input = JSON.parse(process.argv[2].match(/<input>\n([\s\S]*?)\n<\/input>/)[1]);
for (const [kind, list] of [['cevap', input.unanswered], ['tanışma', input.accepted]]) {
  if (list === null) { console.log(`UYARI ${kind}: okunamadı`); continue; }
  for (const p of list) console.log(p.skip ? `ATLANDI ${p.name}: ${p.skipReason}` : `TASLAK ${kind} ${p.name}: [metin]`);
}
console.log(`Kalan davet hakkı: ${input.invitesLeft}`);
