# Connect Claude to Roblox Studio

Roblox Studio has its own MCP server. Menus can change, so if something is missing, check https://create.roblox.com/docs/studio/mcp before you guess.

1. Install or update Roblox Studio and the Claude desktop app. This works on a computer, not on a phone, a tablet or in the browser.
2. Open Studio and open a new, empty Baseplate.
3. Open Assistant and click the three dots, then **Manage MCP Servers**.
4. Turn on **Enable Studio as MCP server**.
5. Open the **Quick connect** list and turn on Claude Desktop.
6. Restart Claude completely, not just the window. A green light in Studio shows that a client is connected.
7. Start a new chat and say "make me a Roblox game".

If it does not work:
- Claude is not in the Quick connect list: install the Claude desktop app, then restart Roblox Studio.
- No green light: turn the switch off and on again, then restart Claude.
- Claude sees no Studio tools: start a new chat. An old chat does not pick them up.

Safety: while this is on, Claude can read and change any place you can open in Studio, not only the one that is open. Turn the switch off when you are done, and save a copy before you let it work on a game you already have.
