// Bon Manje Kreyol: project setup and launcher.
//
// What it does, in order:
//   1. Installs the npm libraries (skipped when they are already up to date).
//   2. Creates .env.local: asks for the MySQL connection details and generates JWT_SECRET.
//   3. Connects to MySQL, creates the database and any missing tables (scripts/schema.sql),
//      and loads the sample data from scripts/data/ when the database is empty.
//   4. Starts the app (next dev) and opens it in the default browser.
//
// Safe to run again: it never deletes anything, it only adds what is missing.
//
// Normally started by setup.bat (Windows) or setup.sh (macOS / Linux), which install
// Node.js first when needed. It can also be run directly with Node.js 20.9 or newer:
//
//   node scripts/setup.mjs [--db-only] [--skip-db] [--no-open] [--port 3000]
//
//   --db-only   set up the database, then stop without starting the app
//   --skip-db   don't touch the database (for example when it is already set up)
//   --no-open   don't open the browser
//   --port N    first port to try for the app (default 3000; the next free one is used)

import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV_FILE = path.join(ROOT, ".env.local");
const SCHEMA_FILE = path.join(ROOT, "scripts", "schema.sql");
const DATA_DIR = path.join(ROOT, "scripts", "data");
const NEXT_BIN = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
const requireFromProject = createRequire(path.join(ROOT, "package.json"));
const isWindows = process.platform === "win32";
const shellEnv = { ...process.env }; // variables set before this script started

// Tables the app queries, and the sample data that fills them (parents before children).
const APP_TABLES = ["customer", "admin", "food_category", "restaurant", "menu_item", "order", "order_item"];
const SAMPLE_DATA = [
  ["food_category", "FoodCategory.csv"],
  ["restaurant", "Restaurant.csv"],
  ["menu_item", "MenuItem.csv"],
  ["customer", "Customer.csv"],
  ["admin", "Admin.csv"],
  ["order", "Order.csv"],
  ["order_item", "OrderItem.csv"],
];

const DB_SETTINGS = [
  { key: "DB_HOST", question: "MySQL host", fallback: "localhost" },
  { key: "DB_USER", question: "MySQL user", fallback: "root" },
  { key: "DB_PASSWORD", question: "MySQL password (leave empty if none)", secret: true },
  { key: "DB_NAME", question: "Database name", fallback: "restaurant" },
];

const MYSQL_HELP = isWindows
  ? "    Install MySQL Community Server from https://dev.mysql.com/downloads/installer/\n" +
    "    and make sure the MySQL service is running (Services app > MySQL > Start)."
  : "    With Homebrew:  brew install mysql && brew services start mysql\n" +
    "    Or download it from https://dev.mysql.com/downloads/mysql/";

const args = process.argv.slice(2);
const options = {
  dbOnly: args.includes("--db-only"),
  skipDb: args.includes("--skip-db"),
  noOpen: args.includes("--no-open"),
  port: args.includes("--port") ? Number(args[args.indexOf("--port") + 1]) : 3000,
};

// ---------- Output ----------

const paint = (code) => (text) => (process.stdout.isTTY ? `\x1b[${code}m${text}\x1b[0m` : text);
const bold = paint("1");
const dim = paint("2");
const green = paint("32");
const yellow = paint("33");
const red = paint("31");
const cyan = paint("36");

const TOTAL_STEPS = 4;
let currentStep = 0;
const step = (title) => console.log(`\n${bold(`[${++currentStep}/${TOTAL_STEPS}] ${title}`)}`);
const done = (message) => console.log(`  ${green("✓")} ${message}`);
const note = (message) => console.log(`  ${yellow("!")} ${message}`);

class SetupError extends Error {}
const fail = (message) => {
  throw new SetupError(message);
};

// ---------- Questions ----------

// Answers are queued as they arrive, so none are lost when they are piped in all at once.
let prompt = null;
let inputClosed = false;
const pendingLines = [];
const waitingForLine = [];

function getPrompt() {
  if (!prompt) {
    prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
    prompt.on("line", (line) => {
      if (waitingForLine.length > 0) waitingForLine.shift()(line);
      else pendingLines.push(line);
    });
    prompt.on("SIGINT", () => {
      // Ctrl+C while a question is waiting
      process.stdout.write("\n");
      process.exit(130);
    });
    prompt.on("close", () => {
      if (process.stdin.isTTY) return; // closed by closePrompt(), not by the end of the input
      inputClosed = true;
      prompt = null;
      for (const resolve of waitingForLine.splice(0)) resolve(null);
    });
  }
  return prompt;
}

function closePrompt() {
  prompt?.close();
  prompt = null;
}

// Resolves to the next line typed, or null when there is no more input.
function readLine(label) {
  if (inputClosed) {
    process.stdout.write(label);
  } else {
    const rl = getPrompt();
    rl.setPrompt(label);
    rl.prompt();
  }
  const answer =
    pendingLines.length > 0
      ? Promise.resolve(pendingLines.shift())
      : inputClosed
        ? Promise.resolve(null)
        : new Promise((resolve) => waitingForLine.push(resolve));
  // Piped answers are not echoed, so end the line ourselves.
  return process.stdin.isTTY ? answer : answer.then((line) => (process.stdout.write("\n"), line));
}

async function ask(question, fallback = "") {
  const label = fallback ? `${question} ${dim(`[${fallback}]`)}: ` : `${question}: `;
  const answer = await readLine(`  ${label}`);
  return answer?.trim() || fallback;
}

async function confirm(question, defaultYes) {
  const answer = await readLine(`  ${question} ${defaultYes ? "[Y/n]" : "[y/N]"}: `);
  if (answer === null) return false; // no more input: never retry or carry on by ourselves
  const text = answer.trim().toLowerCase();
  return text ? text.startsWith("y") : defaultYes;
}

// Like ask(), but shows * instead of the characters typed.
async function askSecret(question) {
  if (!process.stdin.isTTY) return ask(question); // piped input: nothing to hide
  closePrompt();
  process.stdout.write(`  ${question}: `);

  return new Promise((resolve) => {
    const input = process.stdin;
    let value = "";

    const finish = () => {
      input.off("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
      resolve(value);
    };

    const onData = (chunk) => {
      for (const char of chunk.toString("utf8")) {
        if (char === "\r" || char === "\n") return finish();
        if (char === "\u0003") {
          // Ctrl+C
          input.setRawMode(false);
          process.stdout.write("\n");
          process.exit(130);
        }
        if (char === "\u007f" || char === "\b") {
          if (value) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
        } else if (char >= " ") {
          value += char;
          process.stdout.write("*");
        }
      }
    };

    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

// ---------- Step 1: libraries ----------

function dependenciesUpToDate() {
  // npm writes node_modules/.package-lock.json at the end of every successful install.
  const marker = path.join(ROOT, "node_modules", ".package-lock.json");
  if (!existsSync(marker) || !existsSync(NEXT_BIN)) return false;
  const installedAt = statSync(marker).mtimeMs;
  return ["package.json", "package-lock.json"].every((file) => {
    const filePath = path.join(ROOT, file);
    return !existsSync(filePath) || statSync(filePath).mtimeMs <= installedAt;
  });
}

function npm(command) {
  return spawnSync(`npm ${command} --no-audit --no-fund`, { cwd: ROOT, stdio: "inherit", shell: true }).status === 0;
}

function installDependencies() {
  if (dependenciesUpToDate()) return done("Libraries already installed");

  console.log(dim("  Downloading the libraries from npm. This can take a few minutes...\n"));
  // npm ci installs the exact versions from package-lock.json; npm install is the fallback.
  const hasLockFile = existsSync(path.join(ROOT, "package-lock.json"));
  if (!((hasLockFile && npm("ci")) || npm("install"))) {
    fail(
      "Installing the libraries failed. Check your internet connection and run the setup again." +
        (isWindows ? "\n    If the app is already running in another window, close it first." : "")
    );
  }
  done("Libraries installed");
}

// ---------- Step 2: .env.local ----------

function loadEnv() {
  // Reads the .env files exactly the way Next.js does.
  const { loadEnvConfig } = requireFromProject("@next/env");
  loadEnvConfig(ROOT, true, { info() {}, error() {} }, true);
  return process.env;
}

function formatEnvValue(value) {
  if (/^[\w.\-@:/+%,~^*!=]*$/.test(value)) return value;
  const escaped = value.replace(/\$/g, () => "\\$"); // Next.js treats $NAME as a variable
  const quote = ["'", "`", '"'].find((q) => !value.includes(q));
  return quote ? quote + escaped + quote : null;
}

function saveEnvValues(values) {
  let text = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";

  for (const [key, value] of Object.entries(values)) {
    const formatted = formatEnvValue(value);
    if (formatted === null) {
      fail(`The value for ${key} contains ', " and \` characters, which .env.local cannot store. Edit .env.local by hand.`);
    }
    const line = `${key}=${formatted}`;
    const existingLine = new RegExp(`^[ \\t]*(export[ \\t]+)?${key}[ \\t]*=.*$`, "m");
    if (existingLine.test(text)) text = text.replace(existingLine, () => line);
    else text += (text && !text.endsWith("\n") ? "\n" : "") + line + "\n";
  }
  writeFileSync(ENV_FILE, text);

  // Read the file back to make sure Next.js will see the same values.
  const env = loadEnv();
  for (const [key, value] of Object.entries(values)) {
    if (key in shellEnv) note(`${key} is also set in your terminal environment; that value is used instead.`);
    else if (env[key] !== value) fail(`${key} was not saved correctly. Open .env.local and set it by hand.`);
  }
}

async function promptDbSettings(settings, current = {}) {
  const values = {};
  for (const setting of settings) {
    values[setting.key] = setting.secret
      ? await askSecret(setting.question)
      : await ask(setting.question, current[setting.key] || setting.fallback || "");
  }
  saveEnvValues(values);
}

async function configureEnv() {
  const existed = existsSync(ENV_FILE);
  let env = loadEnv();

  const missing = DB_SETTINGS.filter((setting) => env[setting.key] === undefined);
  if (missing.length > 0) {
    console.log(
      existed
        ? "  .env.local is missing some database settings."
        : "  Enter your MySQL connection details (press Enter to accept the value in brackets)."
    );
    await promptDbSettings(missing);
    done(existed ? "Database settings saved" : "Created .env.local");
  } else {
    done("Database settings found in .env.local");
  }

  env = loadEnv();
  if (env.JWT_SECRET) {
    done("JWT_SECRET found");
  } else {
    saveEnvValues({ JWT_SECRET: randomBytes(32).toString("hex") });
    done("Generated a JWT_SECRET for customer logins");
  }
}

// ---------- Step 3: database ----------

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  text = text.replace(/^﻿/, ""); // byte order mark

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.length > 1 || r[0] !== "");
}

async function loadSampleData(connection) {
  for (const [table] of SAMPLE_DATA) {
    const [[{ count }]] = await connection.query(`SELECT COUNT(*) AS count FROM \`${table}\``);
    if (Number(count) > 0) return done("The database already has data, so the sample data was not loaded");
  }

  const loaded = [];
  await connection.beginTransaction();
  try {
    for (const [table, file] of SAMPLE_DATA) {
      const [header, ...rows] = parseCsv(readFileSync(path.join(DATA_DIR, file), "utf8"));
      const columns = header.map((name) => name.trim());
      if (!columns.every((name) => /^\w+$/.test(name))) throw new Error(`Unexpected column name in ${file}`);
      // Empty cells become NULL instead of an empty string.
      const values = rows.map((row) => columns.map((_, i) => (row[i] === undefined || row[i] === "" ? null : row[i])));
      if (values.length > 0) {
        const columnList = columns.map((name) => `\`${name}\``).join(", ");
        await connection.query(`INSERT INTO \`${table}\` (${columnList}) VALUES ?`, [values]);
      }
      loaded.push(`${values.length} ${table}`);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  }
  done(`Loaded sample data: ${loaded.join(", ")}`);
}

async function prepareDatabase(mysql, settings) {
  const { host, user, password, database } = settings;
  if (!/^\w+$/.test(database ?? "")) {
    throw new Error(`DB_NAME "${database ?? ""}" should contain only letters, numbers and underscores.`);
  }

  const connection = await mysql.createConnection({
    host,
    user,
    password,
    connectTimeout: 10_000,
    multipleStatements: true, // schema.sql has several statements
  });
  try {
    done(`Connected to MySQL at ${host}`);

    const [databases] = await connection.query("SHOW DATABASES");
    const exists = databases.some((row) => String(Object.values(row)[0]).toLowerCase() === database.toLowerCase());
    if (exists) {
      done(`Found database "${database}"`);
    } else {
      await connection.query(`CREATE DATABASE \`${database}\``);
      done(`Created database "${database}"`);
    }
    await connection.query(`USE \`${database}\``);

    const [tables] = await connection.query("SHOW TABLES");
    const existing = new Set(tables.map((row) => String(Object.values(row)[0]).toLowerCase()));
    const missing = APP_TABLES.filter((table) => !existing.has(table));
    if (missing.length > 0) {
      await connection.query(readFileSync(SCHEMA_FILE, "utf8"));
      done(`Created tables: ${missing.join(", ")}`);
    } else {
      done("All tables exist");
    }

    await loadSampleData(connection);
  } finally {
    await connection.end();
  }
}

function describeDbError(error, { host, user }) {
  switch (error.code) {
    case "ECONNREFUSED":
      return `Could not reach MySQL at ${host}. Make sure MySQL is installed and running.\n${MYSQL_HELP}`;
    case "ENOTFOUND":
    case "EAI_AGAIN":
      return `The MySQL host "${host}" was not found. Check DB_HOST.`;
    case "ETIMEDOUT":
      return `Timed out connecting to MySQL at ${host}. Check DB_HOST and your network or firewall.`;
    case "ER_ACCESS_DENIED_ERROR":
      return `MySQL rejected the user "${user}" with that password. Check DB_USER and DB_PASSWORD.`;
    case "ER_DBACCESS_DENIED_ERROR":
    case "ER_TABLEACCESS_DENIED_ERROR":
    case "ER_SPECIFIC_ACCESS_DENIED_ERROR":
      return `The MySQL user "${user}" is not allowed to create the database or tables.\n` +
        "    Use an account with more rights, or run the setup with --skip-db if the database is already set up.";
    default:
      return error.code ? `${error.message} (${error.code})` : error.message;
  }
}

async function setupDatabase() {
  const mysql = requireFromProject("mysql2/promise");

  for (;;) {
    const env = loadEnv();
    const settings = { host: env.DB_HOST, user: env.DB_USER, password: env.DB_PASSWORD, database: env.DB_NAME };
    try {
      await prepareDatabase(mysql, settings);
      return;
    } catch (error) {
      if (error instanceof SetupError) throw error;
      console.log(`  ${red("✗")} ${describeDbError(error, settings)}\n`);

      if (await confirm("Re-enter the database settings?", true)) {
        await promptDbSettings(DB_SETTINGS, env);
        continue;
      }
      if (await confirm("Start the app anyway? Pages that need the database will show errors", false)) {
        note("Continuing without the database. Run the setup again once MySQL is ready.");
        return;
      }
      fail("Setup stopped because the database is not ready. Fix the problem above and run the setup again.");
    }
  }
}

// ---------- Step 4: start the app ----------

function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port);
  });
}

async function findFreePort(start) {
  for (let port = start; port < start + 20 && port <= 65535; port++) {
    if (await isPortFree(port)) return port;
  }
  fail(`No free port found between ${start} and ${start + 19}. Try --port with another number.`);
}

function openBrowser(url) {
  const [command, commandArgs] = isWindows
    ? ["cmd", ["/c", "start", "", url]]
    : process.platform === "darwin"
      ? ["open", [url]]
      : ["xdg-open", [url]];
  const child = spawn(command, commandArgs, { stdio: "ignore", detached: !isWindows, windowsHide: true });
  child.on("error", () => note(`Could not open the browser. Go to ${url} yourself.`));
  child.unref();
}

// Resolves to true once the app answers, or false if it stopped or took too long.
async function waitUntilReady(url, exited) {
  let appStopped = false;
  exited.then(() => (appStopped = true));
  const deadline = Date.now() + 3 * 60_000;

  while (!appStopped && Date.now() < deadline) {
    try {
      // The first request also compiles the home page, so the browser opens on a ready page.
      await fetch(url, { signal: AbortSignal.timeout(2 * 60_000) });
      return true;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  return false;
}

async function launch() {
  if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) {
    fail("--port must be a number between 1 and 65535.");
  }
  const port = await findFreePort(options.port);
  if (port !== options.port) note(`Port ${options.port} is busy, using ${port} instead`);

  const url = `http://localhost:${port}`;
  console.log(`  Starting the app at ${cyan(url)} ${dim("(the first start can take a little while)")}`);
  console.log(`  ${dim("Press Ctrl+C to stop the app.")}\n`);

  const app = spawn(process.execPath, [NEXT_BIN, "dev", "--port", String(port)], { cwd: ROOT, stdio: "inherit" });
  const exited = new Promise((resolve) => app.on("exit", (code, signal) => resolve({ code, signal })));

  // Ctrl+C reaches the app too; wait for it to shut down instead of quitting first.
  let stopping = false;
  process.on("SIGINT", () => (stopping = true));
  process.on("SIGTERM", () => {
    stopping = true;
    app.kill("SIGTERM");
  });

  waitUntilReady(url, exited).then((ready) => {
    if (ready) {
      console.log(`\n  ${green("✓")} ${bold("Bon Manje Kreyol is running at")} ${cyan(url)}\n`);
      if (!options.noOpen) openBrowser(url);
    } else if (!stopping) {
      note(`The app is taking longer than expected. Once it is ready, go to ${url}`);
    }
  });

  const { code, signal } = await exited;
  process.exitCode = stopping || signal ? 0 : (code ?? 1);
}

// ---------- Main ----------

async function main() {
  console.log(bold("\nBon Manje Kreyol setup"));

  step("Installing libraries");
  installDependencies();

  step("Configuring .env.local");
  await configureEnv();

  step("Preparing the database");
  if (options.skipDb) note("Skipped (--skip-db)");
  else await setupDatabase();
  closePrompt();

  if (options.dbOnly) {
    console.log(`\n  ${green("✓")} Database ready. Start the app with: ${cyan("npm run dev")}\n`);
    return;
  }

  step("Starting the app");
  await launch();
}

main().catch((error) => {
  closePrompt();
  if (error instanceof SetupError) console.error(`\n  ${red("✗")} ${error.message}\n`);
  else console.error(`\n  ${red("✗")} Unexpected error:`, error);
  process.exitCode = 1;
});
