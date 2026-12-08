import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";
import parseRack from "../rack-config.js";

function productionUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
    throw new Error("DEPLOY_URL must be an HTTPS URL without credentials, query, or fragment.");
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url;
}

function checkConfig(env) {
  for (const key of ["FTP_SERVER", "FTP_USERNAME", "FTP_PASSWORD", "FTP_SERVER_DIR", "DEPLOY_URL"]) {
    if (!env[key]?.trim()) throw new Error("Missing deployment setting: " + key);
  }
  if (!/^[a-z0-9.-]+$/i.test(env.FTP_SERVER)) {
    throw new Error("FTP_SERVER must be a hostname without a URL scheme or path.");
  }
  const directory = env.FTP_SERVER_DIR;
  if (!directory.endsWith("/") || !directory.replace(/[/.]/g, "").trim() ||
      directory.split("/").includes("..") || /[\\\r\n]/.test(directory)) {
    throw new Error("FTP_SERVER_DIR must name a dedicated site directory ending with /.");
  }
  if (!["ftps", "ftps-legacy"].includes(env.FTP_PROTOCOL)) {
    throw new Error("FTP_PROTOCOL must be ftps or ftps-legacy.");
  }
  const port = Number(env.FTP_PORT);
  if (!/^\d+$/.test(env.FTP_PORT) || port < 1 || port > 65535) {
    throw new Error("FTP_PORT must be between 1 and 65535.");
  }
  productionUrl(env.DEPLOY_URL);
  console.log("Deployment settings are present.");
}

async function loadPublicFile(base, path, release) {
  const url = new URL(path, base);
  url.searchParams.set("deploy", release);
  const response = await fetch(url, {
    headers: { "Cache-Control": "no-cache" },
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error((path || "Homepage") + " returned HTTP " + response.status + ".");
  return response.text();
}

async function smoke(env) {
  const base = productionUrl(env.DEPLOY_URL);
  const release = env.RELEASE_SHA;
  if (!/^[0-9a-f]{40}$/.test(release)) throw new Error("RELEASE_SHA must be the full commit SHA.");
  const expectedRack = JSON.parse(await readFile("dist/rack.json", "utf8"));

  for (let attempt = 1; ; attempt++) {
    try {
      const [marker, homepage, rack, css, app] = await Promise.all(
        ["release.json", "", "rack.json", "styles.css", "app.js"]
          .map((file) => loadPublicFile(base, file, release))
      );
      assert.equal(JSON.parse(marker).commit, release, "The live release does not match this commit.");
      assert.ok(homepage.includes("rack-config.js"), "The live homepage does not resemble the app.");
      assert.ok(css.includes("--blue"), "The live stylesheet is missing.");
      assert.ok(app.includes("rack.json"), "The live script does not load the catalog.");
      assert.deepEqual(JSON.parse(rack), expectedRack, "The live catalog differs from the release.");
      console.log("Verified the live release, homepage, assets, and catalog for " + release + ".");
      return;
    } catch (error) {
      if (attempt === 4) throw error;
      console.log("Live check " + attempt + " failed. Retrying in 5 seconds.");
      await setTimeout(5_000);
    }
  }
}

try {
  switch (process.argv[2]) {
    case "validate":
      parseRack(JSON.parse(await readFile("rack.json", "utf8")));
      console.log("Project catalog is valid.");
      break;
    case "config":
      checkConfig(process.env);
      break;
    case "smoke":
      await smoke(process.env);
      break;
    default:
      throw new Error("Use validate, config, or smoke.");
  }
} catch (error) {
  // Don't print configuration inputs or JSON contents on error.
  console.error("Deployment check failed: " + error.message);
  process.exitCode = 1;
}
