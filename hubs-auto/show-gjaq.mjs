import fs from 'node:fs';
const OUT = 'D:/dsh-workspace/hubs-auto/gjaq';
for (const id of process.argv.slice(2)) {
  console.log('\n########## ' + id + ' ##########');
  try {
    const d = JSON.parse(fs.readFileSync(`${OUT}/quiz-${id}.json`, 'utf8'));
    for (const q of d.questions) {
      console.log(`Q${q.num} [${q.qid}] ${q.type} ${q.stem}`);
      for (const o of (q.options || [])) console.log(`   ${o.letter}. ${o.text}`);
    }
  } catch (e) { console.log('QUIZ ERR', e.message); }
  try { console.log('DISC: ' + fs.readFileSync(`${OUT}/disc-${id}.txt`, 'utf8').slice(0, 900)); } catch (e) { console.log('DISC ERR', e.message); }
}
