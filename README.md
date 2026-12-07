# mystuff.co.ke

> I got bored, so I built this to track my projects. Have fun.

A personal directory for the apps and experiments on my subdomains. On desktop, projects sit in a server rack with online, offline, and empty bays, a clickable patch panel, and a side terminal. On mobile, they appear in a scrollable table.

## Run locally

Open [index.html](index.html) in a browser. The site uses plain HTML, CSS, and JavaScript, so there's nothing to install or build. To serve it over HTTP, run this from the repository root and open [localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Add a project

Edit the `rack` array in [app.js](app.js). Entries are displayed from top to bottom, and `null` leaves a bay empty. Set `state` to `"online"` or `"offline"` for the display, and use `patched: false` for an online bay without a patch cable.

```js
{
  name: "Planner",
  subdomain: "planner",
  description: "A small app for planning my week.",
  state: "online",
  launchUrl: "https://planner.mystuff.co.ke",
}
```

Use `launchUrl` for the real app URL. A configured project gets an **Open** button on desktop and a link in the mobile table. Without a URL, **Run** shows a simulated launch in the desktop terminal.

## Try the terminal

Click the monitor, type a command, and press Enter. Start with `help` or `ls`. Try `ssh tools` followed by `details`, or run `details relay` from the local prompt. There's a surprise waiting at `telnet`.

The rack status and terminal sessions are simulated in the browser. The directory links open the configured apps.
