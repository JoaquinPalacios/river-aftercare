/**
 * Local HTTPS origin for the withdrawal-flush regression.
 *
 * The marketing loader only arms on https://riveraftercare.com.au when
 * location.port is empty, so TLS listens on 443 and reverse-proxies to
 * next start. Binding 443 needs root; that child only proxies to loopback.
 * Nothing in this process opens an upstream socket to Google.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import tls from "node:tls";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const runtimeDir = "/tmp/withdrawal-flush";
const certDir = path.join(runtimeDir, "certs");
const tlsPidPath = path.join(runtimeDir, "tls.pid");
const nextPort = 4188;
const healthPort = 4199;
const tlsPort = 443;
const nodeBin = "/usr/local/bin/node";
const scriptPath = fileURLToPath(import.meta.url);

function ensureCertificate() {
  fs.mkdirSync(certDir, { recursive: true });
  const key = path.join(certDir, "key.pem");
  const cert = path.join(certDir, "cert.pem");
  if (fs.existsSync(key) && fs.existsSync(cert)) {
    return { key, cert };
  }
  const result = spawnSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-keyout",
      key,
      "-out",
      cert,
      "-days",
      "2",
      "-nodes",
      "-subj",
      "/CN=riveraftercare.com.au",
      "-addext",
      "subjectAltName=DNS:riveraftercare.com.au,DNS:app.riveraftercare.com.au,DNS:demo.riveraftercare.com.au,DNS:localhost",
    ],
    { stdio: "inherit" }
  );
  if (result.status !== 0) {
    throw new Error("openssl certificate generation failed");
  }
  return { key, cert };
}

function commandLine(pid) {
  try {
    return fs.readFileSync(`/proc/${pid}/cmdline`, "utf8");
  } catch {
    return "";
  }
}

function killRecordedTls() {
  if (!fs.existsSync(tlsPidPath)) {
    return;
  }
  const pid = Number(fs.readFileSync(tlsPidPath, "utf8").trim());
  fs.rmSync(tlsPidPath, { force: true });
  if (!Number.isInteger(pid) || pid <= 0) {
    return;
  }
  if (!commandLine(pid).includes("withdrawal-flush-server.mjs")) {
    return;
  }
  spawnSync("sudo", ["-n", "kill", "-TERM", String(pid)], { stdio: "ignore" });
}

function startTls() {
  const { key, cert } = ensureCertificate();
  fs.writeFileSync(tlsPidPath, String(process.pid));
  const server = https.createServer(
    {
      key: fs.readFileSync(key),
      cert: fs.readFileSync(cert),
    },
    (request, response) => {
      const upstream = http.request(
        {
          hostname: "localhost",
          port: nextPort,
          method: request.method,
          path: request.url,
          headers: {
            ...request.headers,
            host: request.headers.host,
          },
        },
        (upstreamResponse) => {
          response.writeHead(
            upstreamResponse.statusCode ?? 502,
            upstreamResponse.headers
          );
          upstreamResponse.pipe(response);
        }
      );
      upstream.on("error", () => {
        if (!response.headersSent) {
          response.writeHead(502);
        }
        response.end();
      });
      request.pipe(upstream);
    }
  );
  server.on("error", (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
  server.listen(tlsPort, "127.0.0.1", () => {
    console.log(`withdrawal TLS listening on 127.0.0.1:${tlsPort}`);
  });
  const parentPid = Number(process.env.WITHDRAWAL_PARENT_PID);
  if (Number.isInteger(parentPid) && parentPid > 0) {
    const watch = setInterval(() => {
      try {
        process.kill(parentPid, 0);
      } catch {
        clearInterval(watch);
        server.close();
        process.exit(0);
      }
    }, 400);
    watch.unref();
  }
}

function waitForHttp(port, timeoutMs) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const attempt = () => {
      const request = http.get(
        { hostname: "localhost", port, path: "/", timeout: 1000 },
        (response) => {
          response.resume();
          resolve(response.statusCode ?? 0);
        }
      );
      request.on("error", () => {
        if (Date.now() - started > timeoutMs) {
          reject(new Error(`nothing accepted connections on port ${port}`));
          return;
        }
        setTimeout(attempt, 300);
      });
    };
    attempt();
  });
}

function waitForTls() {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const attempt = () => {
      const socket = tls.connect({
        host: "127.0.0.1",
        port: tlsPort,
        servername: "riveraftercare.com.au",
        rejectUnauthorized: false,
      });
      socket.once("secureConnect", () => {
        socket.end();
        resolve();
      });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() - started > 30_000) {
          reject(new Error("TLS proxy did not accept connections on port 443"));
          return;
        }
        setTimeout(attempt, 200);
      });
    };
    attempt();
  });
}

async function startApp() {
  const buildId = path.join(root, ".next-e2e", "BUILD_ID");
  if (!fs.existsSync(buildId)) {
    throw new Error(
      "Missing .next-e2e build. Build with CARE_GUIDE_E2E_BUILD=1 before starting this server."
    );
  }
  killRecordedTls();
  ensureCertificate();
  const nextBin = path.join(
    root,
    "node_modules",
    "next",
    "dist",
    "bin",
    "next"
  );
  const next = spawn(
    nodeBin,
    // Bind localhost, not 127.0.0.1. Next normalises the loopback address to
    // localhost inside the proxy request and then treats a mismatched rewrite
    // as a new request, which 404s. The browser still uses the apex hostname.
    [nextBin, "start", "--hostname", "localhost", "--port", String(nextPort)],
    {
      cwd: root,
      env: {
        ...process.env,
        PATH: `/usr/local/bin:${process.env.PATH ?? ""}`,
        CARE_GUIDE_E2E_BUILD: "1",
        CARE_GUIDE_ROOT_DOMAIN: "riveraftercare.com.au",
        CARE_GUIDE_METADATA_BASE: "https://riveraftercare.com.au",
        VERCEL_ENV: "production",
        NEXT_PUBLIC_GTM_ENABLED: "true",
        NEXT_PUBLIC_GTM_ID: "GTM-MDXNQVGB",
        NEXT_PUBLIC_GA4_MEASUREMENT_ID: "G-K1KZ2H8Y84",
        SENTRY_AUTH_TOKEN: "",
        SENTRY_ORG: "",
        SENTRY_PROJECT: "",
        SENTRY_UPLOAD_SOURCEMAPS: "",
        NODE_ENV: "production",
      },
      stdio: "inherit",
    }
  );
  const tlsChild = spawn(
    "sudo",
    [
      "-n",
      "--preserve-env=WITHDRAWAL_PARENT_PID",
      nodeBin,
      scriptPath,
      "--tls",
    ],
    {
      stdio: "ignore",
      env: {
        ...process.env,
        WITHDRAWAL_PARENT_PID: String(process.pid),
      },
    }
  );
  let health;
  const shutdown = () => {
    next.kill("SIGTERM");
    tlsChild.kill("SIGTERM");
    killRecordedTls();
    health?.close();
  };
  process.on("SIGTERM", () => {
    shutdown();
    process.exit(0);
  });
  process.on("SIGINT", () => {
    shutdown();
    process.exit(0);
  });
  try {
    await waitForHttp(nextPort, 120_000);
    await waitForTls();
  } catch (error) {
    shutdown();
    throw error;
  }
  health = http.createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/plain" });
    response.end("ok");
  });
  await new Promise((resolve) => {
    health.listen(healthPort, "127.0.0.1", () => resolve());
  });
  console.log(`withdrawal health listening on 127.0.0.1:${healthPort}`);
  await new Promise((resolve) => {
    next.on("exit", resolve);
    tlsChild.on("exit", resolve);
  });
}

if (process.argv.includes("--tls")) {
  startTls();
} else {
  startApp().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
