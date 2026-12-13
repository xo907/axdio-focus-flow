# Focus Flow

![Focus Flow](store/icon.png)

A focus timer that works with your music. Start a 25-minute focus session and your music plays; when it's time for a break, the music pauses, and it starts again when you go back to work. Long breaks every few rounds, a count of today's sessions and a week at a glance.

A plugin for [Axdio](https://github.com/xo907/axdio), the self-hosted music server. Works with Axdio 2.12.0 and newer.

## What it does

- **Focus Flow** in the account menu (Extras on phones) and a card on the home page open the timer.
- **Start focus** begins a 25-minute session and starts your music. When it ends, the music pauses for a 5-minute break,
  and starts again when the break is over. Every 4th break is a 15-minute long one.
- **Pause**, **Skip** and **Reset** do what they say. The timer keeps running while you browse the player, and a toast
  tells you when a session or break ends.
- A bar chart shows your focus sessions over the last 7 days.
- **Timer settings** change the lengths, how often a long break comes, and whether music pauses and plays on its own.
  They follow you to every device.

Pausing and resuming music uses the player's own engine (`plugin.AX`), which isn't a stable interface. If a future Axdio
changes it, the timer keeps working and only the music control stops.

## Install

In Axdio's admin panel, open **Plugin Store** and search for **Focus Flow** (it's listed under **Found on GitHub**).

Or choose **Plugins → Add a plugin** and paste:

```
https://github.com/xo907/axdio-focus-flow
```

Axdio installs the newest release and can keep it up to date on its own.

It adds: player scripts and styles.

## License

MIT
