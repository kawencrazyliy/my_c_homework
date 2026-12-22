import fs from "node:fs";
const mk = (chapter, answers) => fs.writeFileSync(`quiz-${chapter}-answers.json`, JSON.stringify({ chapter, answers }, null, 1));
const arr = (s) => s.split(" ").map(x => [x]);
// Unit 1
{
  const a = {};
  const singles = { 676236:"A",676237:"B",676238:"C",676239:"A",676240:"C",676241:"A",676242:"D",676243:"A",676244:"D",676245:"A",676246:"B",676247:"C",676248:"B",676249:"A" };
  Object.assign(a, singles);
  a["676250"]=["A","C"]; a["676251"]=["B","C"]; a["676252"]=["B","D"]; a["676253"]=["A","B"]; a["676254"]=["A","B","C"]; a["676255"]=["C","D"];
  const fills = ["frolicking","traffickers","squeak","roar","bellow","croak","howl","grunt","moo","accelerated","broadening","houses","bridge","water","capped","cupped","cornered","bossing","black","over"];
  fills.forEach((v,i) => a[String(676256+i)] = [v]);
  mk("582277", a);
}
// Unit 2
{
  const a = {};
  ["true","false","true","false","true","true","false","true","false","true"].forEach((v,i) => a[String(676305+i)] = v);
  mk("582293", a);
}
// Unit 3
{
  const a = {};
  ["B","C","B","D","C","A"].forEach((v,i) => a[String(676341+i)] = v);
  const fills1 = ["immoral","imbalance","illegal","illiterate","irregularly","irresponsible","spokesperson","chairperson","refurnish","unwrap","repaved","unbuckling","refuel","fend","fences","defended","offensive","offends","offence"];
  fills1.forEach((v,i) => a[String(676347+i)] = [v]);
  const fills2 = ["scraping the bottom of the barrel","full tilt","break down barriers","behind bars","Massive Open Online Course","donation","babysitter","resemblance","disturbance","otherwise","survived","Dear John letter","Romance of the Three Kingdoms"];
  fills2.forEach((v,i) => a[String(676366+i)] = [v]);
  a["676379"] = "false";
  a["676380"] = ["Yes, the word 'odd' has the same meaning in both sentences: it means 'more than' or 'a little over'."];
  a["676381"] = ["Yes, the word 'odd' has the same meaning in both sentences: it means 'occasional' or 'spare'."];
  mk("582304", a);
}
// Unit 4
{
  const a = {};
  ["A","C","D","D","C","A","B","A","A","C","B"].forEach((v,i) => a[String(676408+i)] = v);
  ["doubt","suspect","childish","childlike"].forEach((v,i) => a[String(676419+i)] = [v]);
  ["true","false","true","true","true","false","false","true","true","true","true","false","false","true","true","true","true"].forEach((v,i) => a[String(676423+i)] = v);
  mk("582315", a);
}
console.log("written", ["582277","582293","582304","582315"].map(c => fs.existsSync(`quiz-${c}-answers.json`)).join(","));
