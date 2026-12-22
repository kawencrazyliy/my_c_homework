import fs from "node:fs";
const s = JSON.parse(fs.readFileSync("state.json", "utf8"));
console.log("COOKIES:", s.cookies.map(c => ({ name: c.name, domain: c.domain, path: c.path, expires: c.expires, secure: c.secure, httpOnly: c.httpOnly })));
console.log("ORIGINS:", s.origins.map(o => ({ origin: o.origin, keys: (o.localStorage||[]).map(k=>k.name) })));
