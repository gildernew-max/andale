# ChatAmigo Mac gateway

This is the small local gateway between the ChatAmigo browser client and Ollama. It is plain Node 20+ and has no runtime dependencies. It owns the tutor prompts, sends only a compact Learning Brain packet, validates model JSON, retries one malformed response, and times out instead of holding the phone UI hostage.

## Exact Mac setup

1. Install Ollama for macOS, then pull the two Phase 1 models:

```sh
ollama pull qwen3:8b
ollama pull qwen3:14b
```

2. From this repository, start the gateway on its safe default port:

```sh
CHATAMIGO_CORS_ORIGINS="http://localhost:5173,http://127.0.0.1:5173" node gateway/server.js
```

The default is `127.0.0.1:8787`. `CHATAMIGO_PORT` may change the port, but `3004`, `3005`, and `3006` are refused because Andale uses them. `CHATAMIGO_TURN_MODEL`, `CHATAMIGO_EVALUATE_MODEL`, `CHATAMIGO_TIMEOUT_MS`, and `CHATAMIGO_OLLAMA_URL` are optional.

3. For an iPhone on the same private Tailscale network, find the Mac's Tailscale IPv4 address with `tailscale ip -4`, then bind only to that address. Add the phone's ChatAmigo origin to the allow-list if it has one; the installed PWA normally uses its configured app origin.

```sh
CHATAMIGO_TAILSCALE_IP="100.x.y.z" \
CHATAMIGO_CORS_ORIGINS="https://your-chatamigo-origin.example" \
node gateway/server.js
```

Do not set Ollama to an open internet address. Ollama remains at `http://127.0.0.1:11434`; Tailscale carries traffic to this gateway, not directly to Ollama.

## launchd example

Save this as `~/Library/LaunchAgents/com.chatamigo.gateway.plist`, changing the repository path and Tailscale IP. The `KeepAlive` setting restarts the gateway after a crash; it does not wake a sleeping Mac.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>com.chatamigo.gateway</string>
  <key>ProgramArguments</key>
  <array><string>/usr/local/bin/node</string><string>/Users/dave/andale/gateway/server.js</string></array>
  <key>WorkingDirectory</key><string>/Users/dave/andale</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>CHATAMIGO_TAILSCALE_IP</key><string>100.x.y.z</string>
    <key>CHATAMIGO_CORS_ORIGINS</key><string>https://your-chatamigo-origin.example</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>/tmp/chatamigo-gateway.log</string>
  <key>StandardErrorPath</key><string>/tmp/chatamigo-gateway-error.log</string>
</dict>
</plist>
```

Load it with:

```sh
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.chatamigo.gateway.plist
launchctl kickstart -k gui/$(id -u)/com.chatamigo.gateway
curl http://127.0.0.1:8787/health
```

Use the actual Node path from `which node` if it is not `/usr/local/bin/node` (Homebrew on Apple silicon is commonly `/opt/homebrew/bin/node`). To stop it later: `launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.chatamigo.gateway.plist`.

## Tailscale checklist

Install Tailscale on both the Mac and iPhone, sign them into the same tailnet, confirm `tailscale ping <iphone-or-mac-name>`, and use the Mac's `tailscale ip -4` address for `CHATAMIGO_TAILSCALE_IP`. Keep the gateway bound to that address and do not expose port 11434. The phone must be able to reach the gateway while the Mac is awake; when it cannot, ChatAmigo uses its labeled scripted local branch.

## Tests

The gateway tests use Node's built-in `node:test` and mock Ollama's `fetch`; they never start Ollama. Run them with:

```sh
node --test gateway/*.test.js
```

## Evaluate response shape

`POST /v1/evaluate` returns up to three correction cards. Each card now includes `whyEs` (the short Spanish explanation shown first) and `whyEn` (the short English gloss revealed on request), alongside `classification`, `learnerForm`, `preferredForm`, and `register`. Older responses containing only `why` remain accepted; the gateway treats that value as the English gloss and supplies a sensible display fallback.
