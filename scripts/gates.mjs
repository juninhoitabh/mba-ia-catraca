import { spawnSync } from "node:child_process";

const project = `${process.env.COMPOSE_PROJECT_NAME ?? "catraca"}-gates`;
const compose = (...args) =>
  spawnSync("docker", ["compose", "-p", project, "-f", "compose.gates.yaml", ...args], {
    stdio: "inherit",
  }).status ?? 1;

const status = compose("run", "--build", "--rm", "gates");
const cleanup = compose("down", "--volumes", "--remove-orphans");
process.exit(status || cleanup);
