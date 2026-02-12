// ============================================================
// Project Timer MCP Server
// ============================================================
// A simple MCP server that lets Claude Code track how long you
// spend on tasks. It provides two tools:
//   - start_timer: begin timing a task
//   - stop_timer:  stop timing and log the result
//
// Timer data is stored in ~/mcp-timers/
//   - active.json : currently running timers
//   - log.csv     : completed timer entries
// ============================================================

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import fs from "fs";
import path from "path";
import os from "os";

// ── Directory & file paths ──────────────────────────────────
// Everything lives in ~/mcp-timers/ so it's easy to find.
const TIMERS_DIR = path.join(os.homedir(), "mcp-timers");
const ACTIVE_FILE = path.join(TIMERS_DIR, "active.json");
const LOG_FILE = path.join(TIMERS_DIR, "log.csv");

// ── Ensure storage exists ───────────────────────────────────
// Create the directory and files if they don't exist yet.
// This runs once when the server starts.
function ensureStorage() {
  if (!fs.existsSync(TIMERS_DIR)) {
    fs.mkdirSync(TIMERS_DIR, { recursive: true });
  }
  if (!fs.existsSync(ACTIVE_FILE)) {
    fs.writeFileSync(ACTIVE_FILE, JSON.stringify({}, null, 2));
  }
  if (!fs.existsSync(LOG_FILE)) {
    fs.writeFileSync(LOG_FILE, "task,start,stop,elapsed_seconds,elapsed_formatted\n");
  }
}

// ── Read & write helpers ────────────────────────────────────
// These keep the rest of the code clean by handling JSON
// parsing and stringifying in one place.
function readActiveTimers() {
  const raw = fs.readFileSync(ACTIVE_FILE, "utf-8");
  return JSON.parse(raw);
}

function writeActiveTimers(timers) {
  fs.writeFileSync(ACTIVE_FILE, JSON.stringify(timers, null, 2));
}

// ── Format elapsed time ─────────────────────────────────────
// Turns a number of seconds into a human-friendly string
// like "1h 23m 45s" or "5m 12s".
function formatElapsed(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);

  return parts.join(" ");
}

// ── Create the MCP server ───────────────────────────────────
const server = new McpServer({
  name: "Project Timer",
  version: "1.0.0",
});

// ── Tool: start_timer ───────────────────────────────────────
// Begins tracking time for a named task.
// The start timestamp is saved to active.json.
// If that task is already being timed, we let the user know
// instead of silently overwriting it.
server.tool(
  "start_timer",
  "Start timing a task. Use this when beginning work on something.",
  { task: z.string().describe("Name of the task to start timing") },
  async ({ task }) => {
    try {
      ensureStorage();
      const timers = readActiveTimers();

      // Check if this task already has a running timer
      if (timers[task]) {
        const startedAt = new Date(timers[task]).toLocaleString();
        return {
          content: [
            {
              type: "text",
              text: `Timer for "${task}" is already running (started at ${startedAt}). Stop it first if you want to restart.`,
            },
          ],
        };
      }

      // Save the start time
      timers[task] = new Date().toISOString();
      writeActiveTimers(timers);

      return {
        content: [
          {
            type: "text",
            text: `Timer started for "${task}". Good luck!`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error starting timer: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ── Tool: stop_timer ────────────────────────────────────────
// Stops the timer for a named task, calculates how long it ran,
// removes it from active.json, and appends a row to log.csv.
server.tool(
  "stop_timer",
  "Stop timing a task and log the elapsed time.",
  { task: z.string().describe("Name of the task to stop timing") },
  async ({ task }) => {
    try {
      ensureStorage();
      const timers = readActiveTimers();

      // Make sure the timer exists before trying to stop it
      if (!timers[task]) {
        const active = Object.keys(timers);
        const hint =
          active.length > 0
            ? `Active timers: ${active.join(", ")}`
            : "No timers are currently running.";
        return {
          content: [
            {
              type: "text",
              text: `No running timer found for "${task}". ${hint}`,
            },
          ],
        };
      }

      // Calculate elapsed time
      const startTime = new Date(timers[task]);
      const stopTime = new Date();
      const elapsedSeconds = Math.round((stopTime - startTime) / 1000);
      const elapsedFormatted = formatElapsed(elapsedSeconds);

      // Remove from active timers
      delete timers[task];
      writeActiveTimers(timers);

      // Append to the CSV log
      // Escape task name in case it contains commas
      const safeTask = `"${task.replace(/"/g, '""')}"`;
      const logLine = `${safeTask},${startTime.toISOString()},${stopTime.toISOString()},${elapsedSeconds},${elapsedFormatted}\n`;
      fs.appendFileSync(LOG_FILE, logLine);

      return {
        content: [
          {
            type: "text",
            text: `Timer stopped for "${task}". Elapsed time: ${elapsedFormatted} (${elapsedSeconds}s). Logged to ~/mcp-timers/log.csv.`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error stopping timer: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ── Start the server ────────────────────────────────────────
// MCP uses stdio (stdin/stdout) to communicate with Claude Code.
// This is the standard transport — no HTTP server needed.
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Project Timer MCP server is running.");
}

main().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
