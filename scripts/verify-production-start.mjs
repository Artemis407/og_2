import { spawn } from "node:child_process";
import { createServer } from "node:net";

const host = "127.0.0.1";

async function availablePort() {
  return await new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, host, () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Could not allocate a production smoke-test port"));
        return;
      }
      const { port } = address;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

const port = await availablePort();
const origin = `http://${host}:${port}`;
const output = [];
const child = spawn(process.execPath, [".output/server/index.mjs"], {
  env: {
    ...process.env,
    HOST: host,
    PORT: String(port),
    // These non-secret placeholders allow auth middleware construction in CI.
    // The public route and CSRF request below never contact this endpoint.
    SUPABASE_URL: process.env.SUPABASE_URL ?? "https://example.invalid",
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY ?? "production-smoke-test",
  },
  stdio: ["ignore", "pipe", "pipe"],
});

for (const stream of [child.stdout, child.stderr]) {
  stream.setEncoding("utf8");
  stream.on("data", (chunk) => output.push(chunk));
}

async function waitForServer() {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Production server exited with ${child.exitCode}`);
    try {
      const response = await fetch(origin);
      if (response.status === 200) return;
      throw new Error(`Homepage returned HTTP ${response.status}`);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Homepage returned")) throw error;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("Production server did not become ready within 15 seconds");
}

try {
  await waitForServer();
  const csrfResponse = await fetch(`${origin}/_serverFn/production-smoke-test`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://example.invalid" },
    body: "{}",
  });
  if (csrfResponse.status !== 403 || (await csrfResponse.text()) !== "Forbidden") {
    throw new Error(
      `Cross-origin server-function request was not rejected (HTTP ${csrfResponse.status})`,
    );
  }
  console.log(`Production bundle started and CSRF rejected a cross-origin request on ${origin}`);
} catch (error) {
  process.stderr.write(output.join(""));
  throw error;
} finally {
  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 5_000)),
  ]);
  if (child.exitCode === null) child.kill("SIGKILL");
}
