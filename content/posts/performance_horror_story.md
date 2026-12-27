---
title: "Software Performance Horror Story"
subtitle: "Dragging a box should not lag"
date: 2026-12-27T10:38:00+02:00
draft: false
tags:
  - AI experiments
---

This is a tale about how slow a program can be and still count as good enough.

### The setup

[ArchiMate](https://en.wikipedia.org/wiki/ArchiMate) is a language of boxes and lines. Architects in large companies use it to draw what their company runs on - the applications, the processes that use them, the servers underneath.

One of the big tools for drawing these diagrams comes from [Bizzdesign](https://en.wikipedia.org/wiki/Bizzdesign) (a company that was involved in developing ArchiMate itself). Some people have to use it at work, and this is how they get it: the modeling program, Enterprise Studio, is a Windows desktop application, but it doesn't run on their computer. It runs on a virtual server somewhere else and they look at it through a browser tab.

Bizzdesign sells this setup themselves. Their help pages call it Enterprise Studio Online: ["Enterprise Studio, but delivered as a cloud solution accessible from a web browser"](https://help.bizzdesign.com/articles/horizzon-help/starting-and-ending-an-enterprise-studio-online-session). To work in it you "start a remote session". Back in 2018 Amazon [wrote](https://aws.amazon.com/blogs/desktop-and-application-streaming/customize-amazon-appstream-2-0-with-your-own-brand/) that Bizzdesign was delivering it with AppStream, Amazon's service for streaming desktop applications.

Say you drag a box. Your mouse movement goes over the network to a data center. The program over there moves the box and redraws its window. The picture of that window gets compressed like a video and sent back to you. Your browser decodes it and puts it on the screen. Then you move the mouse a few more pixels.

In my [previous horror story](/posts/architecture-horror-story-1/) I was upset about a proxy that somebody wanted to deploy in another data center, 30 ms away. This time it's the box you are dragging that is in another data center.

### The problem

I didn't measure Bizzdesign. What I write here comes from people who use it, from public reviews and from its own documentation.

Dragging a box is laggy. You move the mouse and the box follows a bit later.

Well... I don't think the trip to the data center explains the lag. People play big 3D games this way. NVIDIA's [GeForce NOW](https://www.nvidia.com/en-us/geforce-now/system-reqs/) streams a game from a data center in 4K at 120 frames per second. It asks for a 45 Mbps connection and less than 80 ms of network latency to the data center. So streaming a window with a few boxes in it can work. My guess is that the program itself is slow. But I don't know for sure.

Saving is slow. Getting your colleagues' changes is slow. And you do have to go and get them, because you don't see what your colleagues are doing while they do it. Everybody works on a copy, commits their changes and then runs an update to receive everybody else's. The [help page](https://help.bizzdesign.com/articles/horizzon-help/updating-a-model-package-with-contributions-from-other-users) says the contributions of other users "are not automatically included in your model package".

It gets worse. While you are working on a diagram, nobody else can move, add or remove anything in it. This is from the [documentation](https://help.bizzdesign.com/articles/horizzon-help/possibilities-and-limitations-in-editing-model-elements-while-working-together):

{{< admonition type=quote open=true >}}
Before changes are committed, the elements users work on in a model are claimed the moment they touch them.

[...]

If a user is editing a view or diagram, which often contains multiple elements, other users cannot make visual changes to it, like moving, removing, and adding elements. Renaming elements remains possible.
{{< /admonition >}}

So if a colleague moved a box in the diagram you need and then went to lunch without committing... you wait for lunch to be over. You can rename things in the meantime.

There is also a [page for administrators](https://help.bizzdesign.com/articles/horizzon-help/removing-a-user-s-claims-on-a-shared-model-package) about removing somebody's claims, "for example, when a user's contributions remain blocked". It comes with a warning that the work this user hasn't synchronized yet "will be lost".

All of this is explained in a part of the help pages called [Collaboration](https://help.bizzdesign.com/articles/horizzon-help/collaboration_ft).

### "It's not too bad"

**How do people react to this, you ask ?**

Some of them complain. They get brushed off, because technically you can still do your work, even with the lag.

The rest got used to it. They say it's not too bad.

This is the part that baffles me. You can see it in the public reviews too. [One of them](https://softwarefinder.com/enterprise-resource-planning-software/bizzdesign/reviews) is titled "Great tool for collaboration" and gives the tool 4 out of 5. Under cons it says:

> I have to admit, most of the time, the tool is pretty slow.

Another one on the same page, also 4 out of 5:

> I use an i7 machine but I'm starting to think I need to upgrade my system if I want a faster experience with BizzDesign.

This person thinks the problem is their own computer! They own a processor that does billions of operations per second and they are thinking about buying a faster one so they can move rectangles around.

And an architecture lead at a financial company with more than 10,000 employees, [in July 2026](https://www.peerspot.com/questions/what-needs-improvement-with-bizzdesign-horizzon):

> We have had very bad experiences with performance over the years.

Over the years... and they are still using it.

In 1968 Douglas Engelbart demonstrated a collaborative real-time editor (the demo is on my list of [talks every developer should watch](/posts/talks-every-developer-should-watch/#2-douglas-engelbart---the-mother-of-all-demos-1968)) and asked the audience this:

{{< admonition type=quote open=true >}}
If in your office, you as an intellectual worker were supplied with a computer display backed up by a computer that was alive for you all day and was instantly responsive to every action you had, how much value can you derive from that?
{{< /admonition >}}

That was 58 years ago.

### Billions of operations per second

I think people forgot how fast computers are. They are impressed by a system that handles a few hundred transactions per second (tps). 1,000 tps sounds like a lot.

Well... a processor core running at 3 GHz ticks 3 billion times a second. At 1,000 tps that leaves 3 million ticks for every transaction, on a single core. What is the system doing with all of them ?

In 2011 Martin Fowler [wrote about LMAX](https://martinfowler.com/articles/lmax.html), a trading platform that processed 6 million orders per second on a single thread, on the servers of that time.

A box in a diagram is 4 numbers: where it is and how big it is. Dragging it changes 2 of them. Telling the other people in the diagram about it means sending them those 2 numbers. I can't find anything in there that should take long enough for a person to notice.

### The experiment

I wanted to see what a shared diagram editor looks like when performance is the first requirement.

So I had AI write a shared editor for models written in ArchiMate 4. A model is the whole collection of boxes and lines, and a diagram shows a part of it. The editor is running at **[archi.mihai-safta.dev](https://archi.mihai-safta.dev/)**. Click **Open the example**, then **Share**, and open the link in a second window (or send it to somebody). Drag a box in one window and watch the other one.

All of the [code](https://github.com/saftacatalinmihai/libs-and-skills/tree/85b764ae817b90232e99045f0c3c69d89c7d4dfe/apps/archi) was written by AI ([Claude Code](https://code.claude.com/docs/en/overview)) under my supervision. The AI worked with 2 things from [my repo](https://github.com/saftacatalinmihai/libs-and-skills). One is [Handmade style](/posts/handmade_style/), a skill: instructions that tell the AI how the code should be written. The other is [`marshal_stream.h`](https://github.com/saftacatalinmihai/libs-and-skills/blob/main/libs/marshal_stream/marshal_stream.h), the C library I extracted from [Delve](/posts/delve_1000_players/), my multiplayer Terraria clone. In the editor it carries the live cursors.

What came out:

- The server is one C program: about 4,000 lines, 3 seconds to compile and 2 MB of memory while nobody is connected. Every model is one SQLite file.
- The browser side is about 5,000 lines of plain JavaScript, with no framework and no build step.
- There is no Save button, no commit and no update. A change is sent the moment you make it and everybody in the model gets it.
- Nothing gets claimed or locked. 2 people can drag boxes in the same diagram at the same time. [The server puts all edits in one order](https://github.com/saftacatalinmihai/libs-and-skills/blob/85b764ae817b90232e99045f0c3c69d89c7d4dfe/apps/archi/public/js/sync.js#L3-L5), so even if both of them move the same box, every browser ends up with an identical diagram.
- You see the other people: their cursors, what they selected and the box they are dragging, while they are dragging it.

{{< post-media "ai-experiments/archi-crowd-1000.png" >}}
{{< figure src="/ai-experiments/archi-crowd-1000.png" alt="The example ArchiMate diagram covered with about a thousand small cursor arrows, with one selected box at the bottom right" title="1,000 visitors simulated by a test program and one real browser, in the example model on a test copy of the server. Every arrow is one visitor's cursor." >}}

### How fast is it ?

I ran the test tool that comes with the editor ([`tests/crowd.c`](https://github.com/saftacatalinmihai/libs-and-skills/blob/85b764ae817b90232e99045f0c3c69d89c7d4dfe/apps/archi/tests/crowd.c)) on my own machine in the cloud, a small one with 4 cores that also runs Delve and a few other things. The tool connects scripted visitors: they are not people, but they speak the same protocol as a browser. Every row of the table below ran for 10 seconds against a freshly started server.

| Scripted visitors connected | An edit reaches the others in (median) | The server uses |
|---|---|---|
| 1,000 in one diagram, all moving the mouse, 20 edits per second in total | 22 ms | 20% of one core, 5 MB of memory |
| 8,000 in one diagram, all moving the mouse, 20 edits per second in total | 112 ms | 42% of one core, 11 MB of memory |
| 15,000 in 1,000 models (15 in each), a quarter of them moving the mouse, 1,500 edits per second in total | 29 ms | 94% of one core, 136 MB of memory |
| 45 in one diagram, all moving the mouse, 15,000 edits per second in total | 4.5 ms | 65% of one core, 6 MB of memory |

The times are medians: half of the edits arrived faster. They also change from one run to the next, more on that below.

The first 2 rows are slower than the last one, and that is on purpose. In a crowd the server [collects edits for a moment](https://github.com/saftacatalinmihai/libs-and-skills/blob/85b764ae817b90232e99045f0c3c69d89c7d4dfe/apps/archi/server/room.c#L260-L271) before it sends them: 1 ms for every 20 people in the model, up to a quarter of a second. With 1,000 visitors that is 50 ms, and with 8,000 it is the full quarter of a second.

The cursors are sent less often too, so that they don't use up the server's upload bandwidth. With 1,000 visitors in a diagram, each cursor was updated about every 0.6 seconds, and with 8,000 once a second. The edits can be a bit late, but they always arrive.

Look at the last row. That's 15,000 edits per second. Each one is checked, put in order, written to SQLite and sent to the other 44 visitors. All of that needs about two thirds of one core.

These are not bank transactions though. A power cut on the server can lose the last moments of editing.

I also tried 20,000 edits per second. The server refused none of them, but the delay grew to more than 100 ms, so that is about where it stops keeping up.

In the browser I loaded a model with 100,000 boxes and about as many lines (about 400,000 records, 58 MB on disk). It opened in 2.3 seconds and finished drawing the diagram a second later. Dragging a box in it ran at 60 frames per second, and so did dragging 1,290 boxes at once. Letting go of the 1,290 boxes froze the page for 0.2 seconds, which was the worst I saw. All of these browser numbers are from Chromium running on that same machine, which doesn't have a graphics card.

{{< post-media "ai-experiments/archi-100k-drag.png" >}}
{{< figure src="/ai-experiments/archi-100k-drag.png" alt="A zoomed out diagram with a grid of thousands of small boxes, 1,290 of them selected" title="Dragging 1,290 selected boxes in a diagram of 100,000 boxes." >}}

With the 1,000 scripted visitors in the diagram (that's the first picture), dragging a box in a real browser ran at 47 frames per second. That one I measured by hand. I changed the test tool so that its visitors join the example's diagram.

### The fine print

These were scripted visitors running on the same machine as the server, so there was no internet between them, and the Cloudflare tunnel in front of the public address wasn't part of the test. The editor has never had 1,000 real people in a diagram. (I'm not sure I could find 1,000 architects who want to be in the same diagram. 😄)

And this is not a replacement for Bizzdesign. My editor has no accounts (whoever has the link can edit) and none of the analysis, portfolio and governance features that companies buy such a platform for. Its rules about which kind of line may connect which boxes come from an unofficial source and haven't been compared with the standard.

The AI's own measurements are in the [README](https://github.com/saftacatalinmihai/libs-and-skills/blob/85b764ae817b90232e99045f0c3c69d89c7d4dfe/apps/archi/README.md#how-many-people). Mine came out worse in most rows, in some of them with twice the processor time. My machine was doing other things at the same time, and it may simply be a slower one.

### Run it yourself

You can check the numbers yourself. On a Linux machine, these commands measure the table above again in about 2 minutes:

```sh
sudo apt-get install git gcc make \
  libsqlite3-dev zlib1g-dev
git clone -b claude/project-thread-pilpee \
  https://github.com/saftacatalinmihai/libs-and-skills
cd libs-and-skills/apps/archi
make bench
```

The script builds the editor. For every row it starts a fresh copy of the server and sends the scripted visitors at that copy. At the end it prints the table, with the name of your processor above it. It also prints every command it runs, so you can run one by hand and change the number of visitors. [The script](https://github.com/saftacatalinmihai/libs-and-skills/blob/85b764ae817b90232e99045f0c3c69d89c7d4dfe/apps/archi/tools/bench.sh) is about 100 lines of shell and the visitors are [one C file](https://github.com/saftacatalinmihai/libs-and-skills/blob/85b764ae817b90232e99045f0c3c69d89c7d4dfe/apps/archi/tests/crowd.c).

The visitors only connect to the machine they run on, so none of this touches my site.

For the browser test with the 100,000 boxes you also need Node 22 or newer and [Playwright](https://playwright.dev/):

```sh
npm install --no-save playwright
npx playwright install chromium
tools/bench.sh browser
```

This is the table it printed on my machine:

```text
Machine: Intel Xeon Processor (Cascadelake), 4 cores, Linux 6.12.113+deb13-amd64
Editor: 85b764a, every row measured for 10 s

| Visitors | Models | Edits/s sent | Arrived at each | Delay, median | 99% under | Server | Memory | On the wire | Wrong |
|---|---|---|---|---|---|---|---|---|---|
| 1000 | 1 | 20 | 20 | 21.7 ms | 49.8 ms | 20.2% of a core | 5 MB | 7.2 MB/s | none |
| 8000 | 1 | 20 | 20 | 111.9 ms | 250.4 ms | 41.6% of a core | 11 MB | 11.3 MB/s | none |
| 15000 | 1000 | 1500 | 1 | 29.1 ms | 52.7 ms | 93.9% of a core | 136 MB | 7.7 MB/s | none |
| 45 | 1 | 15000 | 14659 | 4.5 ms | 22.1 ms | 65.3% of a core | 6 MB | 113.2 MB/s | none |
| 45 | 1 | 20000 | 19518 | 106.2 ms | 348.1 ms | 59.6% of a core | 15 MB | 151.0 MB/s | none |
```

"Arrived at each" is how many edits per second one visitor got from the others in its model. In the third row the 1,500 edits are spread over 1,000 models, so a visitor only sees the 1 or 2 per second from its own model. In the last 2 rows a visitor's own edits are confirmed with a short reply instead, so each of the 45 gets 44 of every 45. "Wrong" counts lost connections, cursor messages that were decoded wrongly and edits that the server refused.

{{< post-media "ai-experiments/archi-bench-output.txt" >}}
[Everything it printed](/ai-experiments/archi-bench-output.txt), with the browser part, exactly as it came out. The numbers in this post are from that run. The only one that isn't is the 47 frames per second with 1,000 visitors, which I measured by hand.

The numbers change from one run to the next. In 4 runs the median for the row with 15,000 visitors was 14, 25, 29 and 39 ms. So if your run prints 14 or 39 where mine printed 29, that's the same result.

### Aftermath

I'm sure the people who make these tools could do better than my experiment. An enterprise tool has a long list of requirements that mine doesn't have. But somewhere on that list "the box moves when I move the mouse" got lost, and nobody put it back, because technically you can still work without it.

And this is not about one tool. Slow and buggy software is everywhere, and people in general just got used to it.

We should expect more from our software. The hardware has been ready for a long time.

If you make a tool where dragging a box lags and you are offended by this post - good, you should be! If you use one and you complained and got brushed off - you were right. And if you keep telling yourself it's not too bad... it is bad. You are sitting in front of a computer that can do billions of things per second.

[Editor source on GitHub](https://github.com/saftacatalinmihai/libs-and-skills/tree/85b764ae817b90232e99045f0c3c69d89c7d4dfe/apps/archi) · [Libs & skills](https://github.com/saftacatalinmihai/libs-and-skills)
