---
title: "Delve - 1,000 players in the same mine at the same time"
date: 2026-12-25T00:10:45+02:00
draft: false
tags:
  - AI experiments
---

I raised [Delve](https://delve.mihai-safta.dev/)'s player limit to 1,000. That's a thousand people digging, fighting and jumping in the same mine at the same time, every one of them visible to every other, on a small 4-core server. No separate rooms, no "you can only see your nearest 50 neighbours". If 1,000 players show up, you see a thousand-player crowd.

The trick that makes it fit: the server spends about **2 bits per player per update** to keep everyone in sync. The old format needed about 49.

{{< wasm-demo "delve" >}}

Click **Play Delve** (or [open it full-screen](https://delve.mihai-safta.dev/)) to join the shared mine right now and see the counter for yourself. `A` / `D` to move, `Space` to jump, left click to dig. On a phone, left stick to move, right stick to mine or attack.

In the [previous post](/posts/delve/) I explained how I reuse the Marshal game state to get a new player up to speed: I don't need the history of every swing of the pickaxe to tell you what's in the mountain now. That part hasn't changed. What changed is everything that happens after you've joined.

As with the rest of Delve, the C code, the tests and the measurements in this post were produced by an AI agent under my direction.

{{< post-media "ai-experiments/crowd-1000.png" >}}
{{< figure src="/ai-experiments/crowd-1000.png" alt="1,000 scripted miners and one real browser in the same mine, counter reads 1001 online" title="1,000 scripted miners plus one real browser on a local test server. The gold +N numbers count miners hidden behind others." >}}

## Why 1,000 is hard

If 1,000 players each need to know about 1,000 players, 20 times a second, that is 20 million player updates per second. Doubling the players roughly quadruples the traffic.

Even sending just an x and a y per player (8 bytes) would take 1.28 Gbit/s. I ran three short upload tests on my server and got between 66 and 173 Mbit/s. Not even close.

The old version hit two walls in a local test when I raised its limit to 1,000:

- A Python gateway sat around the C game and built a separate message for every player. It filled a CPU core at about 500 players, and at 1,000 the mine ran at 26 steps per second instead of 60. Slow motion mining.
- A quick prototype replaced the Python networking with C but kept the old message format. That fixed the speed. It also needed 989 Mbit/s.

The usual way out is to show each player only their nearest neighbours. That was the AI's first proposal, with a cap of 32 to 64 visible players. I turned it down. If 1,000 people are in my mine, I want to see 1,000 people. That left exactly one thing to reduce: the number of bits per player.

## Send only surprises

Someone holding `D` keeps running right. They speed up, hit walls, step up ledges and fall into holes, and all of that follows from the rules of the game and the shape of the rock. A browser that has the rules, the rock and the button needs nothing more until the button changes.

This is an old idea. *Age of Empires* ran the same simulation on every PC and sent only the players' commands; its developers worked out that sending unit positions would have capped them at about 250 moving units ([1500 Archers on a 28.8](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond)). The catch with that design, called lockstep, is that the game can only run as fast as the slowest machine.

Delve borrows the prediction but keeps a server in charge:

- The server never waits for anyone. A slow player only affects themselves.
- Browsers send buttons and aim, never positions, so a modified browser can't just announce that it's somewhere else.
- Predictions can be wrong. The server keeps its own copy of what every browser believes, and when that copy drifts more than 1/32 of a tile from the real game, it sends a correction.

How often is a prediction wrong ? With 1,000 busy miners, an average update contains 2.5 position corrections. The other 99.7% of miners are already where they should be.

## What happens when you press a key

Say you press `D`. Your miner moves immediately; your browser doesn't wait for the server to agree. The change itself goes out as a message of about 3 bytes.

The server applies it on its next step, 60 times a second. Every third step it builds **one** update for everyone: which buttons changed, which tiles were dug, who got hurt, plus the rare corrections. Every browser runs the same three game steps using those button changes, so your key press moves your miner on everyone's screen without the server ever sending your position.

The update also includes the exact state of your own miner and the last input the server has processed. Your browser starts from there and [replays any newer inputs](https://github.com/saftacatalinmihai/delve/blob/83681fc1f02c0b662b8bb9a61d46a7395a18703f/src/multiplayer.c#L264-L353). If the prediction was right, you see nothing.

The same split applies to everything in the mine. Arrows fly and stop at rock on their own; the server only says who fired, which way and when. Loot falls and flies to the nearest miner on its own. The rock is the one thing browsers never guess about: every dug tile comes from the server.

## Getting to 2 bits

Most questions about a player have a boring answer. Did they press anything new ? Usually not. Is their position wrong ? Almost never.

An ordinary format spends at least one bit on each yes/no answer. Delve uses an [adaptive range coder](https://github.com/saftacatalinmihai/delve/blob/83681fc1f02c0b662b8bb9a61d46a7395a18703f/src/wire.h#L138-L166), the same family of technique as the LZMA compressor in 7-Zip. It keeps a running estimate of how likely each answer is, and expected answers cost much less than a bit. If "no" is 98% likely, a "no" costs 0.03 bits and a "yes" costs 5.6. There are separate estimates for different situations: a running player and a player in mid-air don't change buttons equally often.

The extremes, all with 1,000 players:

| What the crowd is doing | Shared update | Bits per player |
|---|---|---|
| Standing still | 14 bytes | 0.12 |
| Walking and jumping | 118 bytes | 0.94 |
| Fighting | 241 bytes | 1.92 |
| Mixed play, all together | 274 bytes | 2.19 |

The state of a thousand idle players fits in 14 bytes, and those bytes also cover the enemies and a checksum.

Every player needs nearly the same information, so the server builds the update once and [sends the same bytes to everyone](https://github.com/saftacatalinmihai/delve/blob/83681fc1f02c0b662b8bb9a61d46a7395a18703f/server/server.c#L285-L341). My favourite part of the code is [`wire_snapshot()`](https://github.com/saftacatalinmihai/delve/blob/83681fc1f02c0b662b8bb9a61d46a7395a18703f/src/wire.h#L927-L1079): the same function writes updates on the server and reads them in the browser, so the two can't disagree about the format.

## Two computers agreeing to the last bit

None of this works unless the server (native code on an Intel CPU) and the browser (WebAssembly) get identical results from the same movement code. A tiny rounding difference would grow until they disagreed about whether someone landed on a ledge. Glenn Fiedler's series on game networking calls identical floating-point results across compilers and processors ["almost impossible to guarantee"](https://gafferongames.com/post/deterministic_lockstep/).

The way out was to avoid the parts that differ. The shared code uses only addition, subtraction, multiplication, division, square roots, comparisons and rounding, which have exactly defined results in both places. No sine, no exponentials. The compiler is told not to fuse a multiply and an add into one instruction (`-ffp-contract=off`), because that rounds differently.

The example that stuck with me: lifetimes are added up one step at a time, never computed in one go. In the 32-bit floats the game uses, adding 1/60 twenty times gives 0.3333334, not 0.3333333. An arrow that disappears one step early on one machine is a disagreement.

Every update ends with a two-byte checksum of all miners' positions. If a browser disagrees, it reconnects and gets a fresh copy of the mine. To test this, 216,000 server messages from busy mines were recorded and replayed through the WebAssembly build. The state matched after every one. All of that was on an Intel machine though. Phones use different processors and haven't been tested yet.

## The server

The server is now one C program that handles the web page, the connections and the game. [The main loop](https://github.com/saftacatalinmihai/delve/blob/83681fc1f02c0b662b8bb9a61d46a7395a18703f/server/server.c#L838-L874) is about as simple as it sounds:

```c
/* simplified from server_run() in server/server.c */
while (!quitting)
{
    sleep_until(next_step);      /* 60 times a second */
    read_everything_that_arrived();
    step_the_mine();
    if (third_step)
    {
        build_one_update();
        for (each player) send(their_few_private_bytes, the_shared_bytes);
    }
}
```

One thread does all the game work, so there are no locks on the game state. The shared update exists once in memory; for each player the server hands the operating system two pointers, one to about 4 private bytes and one to the shared bytes. The sending order rotates every update so nobody is always last.

At 1,000 local players a game step took 0.46 ms out of the 16.7 ms available, and building an update took 0.53 ms. Handing the update to 1,000 connections took about 10 ms. Roughly two thirds of the server's CPU time goes on that last part. The game itself is now the cheap bit.

## The numbers

Scripted players connected through the real public address (a Cloudflare Tunnel in front of the server), 25 seconds at each size:

| Players | Updates per player | Input confirmed, typical | Data sent | Server CPU |
|---|---|---|---|---|
| 64 | 20/s | 21 ms | 0.34 Mbit/s | 4% |
| 250 | 20/s | 24 ms | 3.5 Mbit/s | 10% |
| 500 | 20/s | 23 ms | 12.8 Mbit/s | 18% |
| 1,000 | 20/s | 46 ms | 43.9 Mbit/s | 28% |

The mine ran at its full 60 steps per second the whole time, and nobody was disconnected. 44 Mbit/s total is 44 kbit/s per player, about 20 MB per hour. One asterisk: the tunnel itself used most of another core at 1,000 players, more than the game did.

These were scripted players running on the server's own machine, the run at 1,000 lasted 25 seconds, and nobody has actually had 1,000 humans in the mine yet. The limit is 1,000; the record so far is a lot lower.

A newcomer joining mid-game gets a full copy of everything: the rock, all players, enemies, loot and the range coder's current estimates. With 1,000 players that is about 37 KB, of which the 320,000-tile map is only 9 KB, because most rock looks like the rock next to it. The full copy is shared too: in one test 1,000 players joined at 200 per second and the server only had to build 102 copies.

## Things that went wrong

All of these were found by two independent AI reviews before release.

- **Players disappeared in crowds.** From the fifth miner on one spot, people were simply not drawn, with nothing to show they were there. The gold "+N" counter in the screenshot exists because of this bug.
- **Clicks got lost.** Internet connections deliver messages in bursts, and when several arrived together only the newest counted, so a quick click could vanish. The server now [keeps up to four](https://github.com/saftacatalinmihai/delve/blob/83681fc1f02c0b662b8bb9a61d46a7395a18703f/server/room.c#L1113-L1155), but only when dropping one would lose a click or a jump.
- **One home could fill the mine.** The limit is four players per address, but a home IPv6 connection has an almost endless supply of addresses. The whole home network now counts as one.
- **Visitors who never read the page could take the server down.** For each unread page the operating system held up to 1.5 MB for about six minutes. A few hundred such requests would have exhausted the memory.
- **A bug that needed 67 days.** The number used to rotate the sending order would eventually overflow, after which some players would be skipped and others served twice. Nobody would have noticed until March.

## How far could it go ?

An in-memory copy of the game with larger limits stayed correct at every size tested, up to 20,000 players. The practical limits come earlier. My server would run out of upload somewhere between 1,000 and 1,800 players. The current design on better hardware could reach about 10,000, though that is calculated from the in-memory runs, not tested over a network. Beyond that, one CPU core can't simulate a spread-out crowd in time.

Honestly, the gameplay gives out first. At the pace the scripted players dig, 1,000 of them spread out would clear the whole mine in about 15 minutes, and they'd be sharing at most 14 enemies. The netcode is ready for a crowd the game doesn't know how to entertain yet. ⛏️

## Update: extracting the reusable multiplayer library

After getting 1,000 players working, I looked at what part of Delve's multiplayer could be pulled out into a reusable single-header C library.

Not all of it belongs in one. The 2-bits-per-player codec in `wire.h` works *because* it knows how Delve's slimes hop, how arrows fly and how dug stone pops out as a pickup. Trying to make that generic would ruin the compression or turn into a framework.

The parts that don't care what the game is came out cleanly into a single-header Dependable C library, [`marshal_stream.h`](https://github.com/saftacatalinmihai/libs-and-skills/blob/main/libs/marshal_stream/marshal_stream.h), which now replaces Delve's old four-file `libmarshal_stream.a` library directly in [Delve](https://github.com/saftacatalinmihai/delve/commit/4ffee82) and runs live on [delve.mihai-safta.dev](https://delve.mihai-safta.dev/):

- **Layered, libc-only by default.** Compiles cleanly from `-std=c89 -pedantic` through C23 and C++ with only the C standard library. Zstd compression, nonblocking IPv4 UDP, Marshal integration and the `NETWORK` radial UI pod are opt-in `#define`s.
- **Same adaptive range coder.** The symmetric bit, symbol and integer range coder from `wire.h` lives at Layer 0, so another game can build its own custom predictive codec on top of it.
- **Transport-agnostic replication state machine.** Instead of calling `recvfrom`, `sendto` and `malloc` internally, `MsSession` takes one caller-owned flat buffer sized to the actual frame and slot count (a small game takes tens of kilobytes instead of the old 3.2 MiB fixed struct) and exposes a pull API (`ms_session_packet_receive` / `ms_session_packet_pop`). With no sockets or stored function pointers inside the state, it survives `dlopen` hot reloads, runs deterministic packet-loss and outage tests without linker mocks, and fuzzes cleanly under ASan and UBSan.
- **Session helpers and Marshal glue.** Includes pure-data helpers for client-side prediction replay (`MsInputRing`), repeating one-shot inputs over UDP (`MsEdgeStamp`), slot reuse (`MsSlotTable`), remote smoothing (`MsInterpClock`), plus optional Marshal schema hashing, layout verification and host-to-guest config sync (while keeping raw Marshal handles off the wire).

I packaged `marshal_stream.h` together with [`marshal_raylib_ui.h`](https://github.com/saftacatalinmihai/libs-and-skills/blob/main/libs/marshal_raylib_ui/marshal_raylib_ui.h), the vendored Marshal runtime (with Delve's fixes) and all three agent skills (`handmade-style`, `marshal-raylib-ui` and the new `marshal-stream` skill) in one repository: **[saftacatalinmihai/libs-and-skills](https://github.com/saftacatalinmihai/libs-and-skills)**.

```sh
npx skills add \
  saftacatalinmihai/libs-and-skills -g
```

[Delve source on GitHub](https://github.com/saftacatalinmihai/delve) · [Single-header libs & skills](https://github.com/saftacatalinmihai/libs-and-skills)
