import { execFileSync } from "node:child_process";
import { profileQuery, profileVariables } from "../shared/github.mjs";
const vars = Object.entries(profileVariables("MaxQian888")).flatMap(([k, v]) => ["-f", `${k}=${v}`]);
process.stdout.write(execFileSync("gh", ["api", "graphql", "-f", `query=${profileQuery}`, ...vars], { maxBuffer: 1 << 26 }));
