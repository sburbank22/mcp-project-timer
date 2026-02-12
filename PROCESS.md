# PROCESS

## 1. What I Built

I built a Project Timer MCP server that adds time tracking functionality to Claude Code. The server exposes two tools: `start_timer` and `stop_timer`. When a timer is started, the server saves a timestamp in `~/mcp-timers/active.json`. When the timer is stopped, it calculates the elapsed time, removes the task from the active file, and appends a log entry to `~/mcp-timers/log.csv`. I chose this project because it was simple enough to understand but still demonstrated multiple MCP tools working together.

## 2. How Claude Code Helped

Claude Code helped generate the initial server structure using `McpServer` and `StdioServerTransport`. It also helped define input schemas using Zod and structure proper error handling. Providing a clear prompt that listed both tools and their expected behavior worked very well.

## 3. Debugging Journey

I initially ran into confusion around file paths and attempted to use `cd index.js`, which failed because it is a file, not a directory. I also had to learn that Claude Code requires an absolute path when adding MCP servers. Another issue was a temporary reconnect failure, which resolved after reloading the MCP connection.

## 4. How MCP Works

Claude Code launches the MCP server as a separate Node process and communicates with it using JSON-RPC over standard input/output (stdio). The server advertises its available tools, receives structured arguments, executes the requested function, and returns structured text output.

## 5. What I’d Do Differently

Next time I would test the server structure earlier and double-check configuration steps before reconnecting.
