import fs from "node:fs";
const t = fs.readFileSync("gjaq-submit-log6.txt","utf8").split(/\r?\n/);
const out=[]; for (const l of t) if (/=====|CONFIRM|本次成绩|最终成绩|已完成 |DONE|Error|NO WORK|VERIFY|FAIL|NO_EDITOR/.test(l)) out.push(l.slice(0,170));
console.log(out.join("\n"));
const have = []; for (const c of ["593332","593333","593334","593335","593336","593337","593338","593339","593340","593341"]) if (fs.existsSync(`gjaq/quiz-${c}-answers.json`)) have.push(c);
console.log("ANSWER FILES:", have.join(","));
