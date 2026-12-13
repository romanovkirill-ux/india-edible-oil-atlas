import { audit } from "../src/data/model.ts";
const result = audit();
console.log(JSON.stringify(result, null, 2));
if (!result.ok) process.exitCode = 1;
