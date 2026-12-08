# mystuff.co.ke

> I got bored, so I built this to track my projects. Have fun.

A personal directory for the apps and experiments on my subdomains. On desktop, projects sit in a server rack with online, offline, and empty bays, a clickable patch panel, and a side terminal. On mobile, they appear in a scrollable table.

## Run locally

The site uses plain HTML, CSS, and JavaScript, so there's nothing to install or build. Serve the folder from the repository root and open [localhost:8000](http://localhost:8000). The browser needs the local server to load the JSON file.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Manage projects

Edit [rack.json](rack.json) in the checkout or through GitHub. To add a project, replace a `null` with its entry. To remove one, replace the entry with `null` to keep the other bay numbers in place. Set `state` to `"online"` or `"offline"`, and use `"patched": false` for an online bay without a patch cable.

```json
{
  "name": "Planner",
  "subdomain": "planner",
  "description": "A small app for planning my week.",
  "state": "online",
  "launchUrl": "https://planner.mystuff.co.ke"
}
```

Use an HTTPS `launchUrl` for the real app. A configured project gets an **Open** button on desktop and a link in the mobile table. Without a URL, **Run** shows a simulated launch in the desktop terminal.

Publish `rack.json` alongside `index.html` on the same HTTPS site. The page only reads the file. Changes go through the repository and hosting accounts with write access. Keep credentials and private data out of the JSON because visitors can read the published file.

## Try the terminal

Click the monitor, type a command, and press Enter. Start with `help` or `ls`. Try `ssh tools` followed by `details`, or run `details relay` from the local prompt. There's a surprise waiting at `telnet`.

The rack status and terminal sessions are simulated in the browser. The directory links open the configured apps.
