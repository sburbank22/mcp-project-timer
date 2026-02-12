# Project Timer MCP Server

This MCP server adds simple time tracking to Claude Code. It provides two tools: `start_timer` and `stop_timer`. The `start_timer` tool saves the current timestamp for a named task inside `~/mcp-timers/active.json`. The `stop_timer` tool calculates the elapsed time, removes the task from the active list, and logs the session to `~/mcp-timers/log.csv`.

This is useful for tracking how long assignments or coding tasks take without leaving Claude Code.

## Installation

1. Run `npm install`
2. Add the server:
   `claude mcp add --transport stdio my-first-mcp -- node /ABSOLUTE/PATH/index.js`
3. Reconnect using `/mcp`

## Example Usage

- Start: `start_timer { task: "Week 4 MCP assignment" }`
- Stop: `stop_timer { task: "Week 4 MCP assignment" }`

Data is stored locally in `~/mcp-timers/`.
