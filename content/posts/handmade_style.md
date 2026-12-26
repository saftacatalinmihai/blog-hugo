---
title: "Handmade style - an AI skill"
date: 2026-12-17T15:58:48+02:00
draft: false
tags:
  - AI experiments
---

I used AI to generate a [skill](https://github.com/saftacatalinmihai/handmade-style) for writing code the way I try to write it myself.

In the [LCARS post](/posts/lcars_journal/) I mentioned some of the programming practices I picked up from the Handmade community. Well... seeing that lately the AI is doing a lot of the writing, I thought if I gave it the same recommendations it might write better code.

So I made a list of people, communities and topics, asked the AI to research them and had it write the [instructions](https://github.com/saftacatalinmihai/handmade-style/blob/ad0da2b5c72d8a96c082c59bb26d2a30841caddd/SKILL.md#L25-L33) and the accompanying [notes and code examples](https://github.com/saftacatalinmihai/handmade-style/tree/ad0da2b5c72d8a96c082c59bb26d2a30841caddd/references).

## What I asked the AI to research and why

I realize there's something funny about asking the AI to write [Handmade](https://handmade.network/manifesto) code. 😄 One of the things I like about [Handmade Hero](https://guide.handmadehero.org) is that I can see how a game works all the way down to the code that puts a pixel on the screen. Even if the AI writes the code for a button I'd still like to be able to follow what happens between clicking the mouse and something changing on the screen.

I put the [Future of Coding](https://feelingof.com/the-name) community (now [Feeling of Computing](https://feelingof.com)) on the list because I'm interested in being able to change a program while I'm using it. In my case I can ask for a change to the [LCARS journal](/posts/lcars_journal/) from the journal itself. There's a nice article on [malleable software](https://www.inkandswitch.com/essay/malleable-software) in the notes the AI came back with.

I asked it to look into **data oriented programming** because I wanted it to consider what I'm going to do with the data and how much of it I have before deciding how to store it.

Take a tile in [Delve](/posts/delve/). I need its color when I draw it, its hardness when I dig through it and [whether it's solid](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L713-L730) when I walk into it. Well... I have 800 x 400 tiles. I don't need 320,000 copies of the color of dirt. I can keep [one byte per tile](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L658-L665) and use that as an index in a [table](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L472-L497).

The notes the AI generated on data oriented design link to [Mike Acton's talk](https://www.youtube.com/watch?v=rX0ItVEVjHc), [Richard Fabian's book](https://www.dataorienteddesign.com/dodbook), [Noel Llopis' article](https://gamesfromwithin.com/data-oriented-design) and [Andrew Kelley's examples](https://www.youtube.com/watch?v=IroPQ150F6c).

For **Casey Muratori** I asked for [semantic compression](https://caseymuratori.com/blog_0015) and [performance](https://www.computerenhance.com/p/welcome-to-the-performance-aware). If the AI tells me it optimized the code for drawing the map I'd like to know how long it took to draw it before and after the change. For semantic compression I was curious if I could get it to write less code.

I picked **Ryan Fleury** for [UI programming](https://www.dgtlgrove.com/p/ui-part-2-build-it-every-frame-immediate) and [memory allocation](https://www.dgtlgrove.com/p/untangling-lifetimes-the-arena-allocator). Say I only want to show the Delete button when I have something selected. If I build the UI every frame that's just an `if`. And if I only need the strings I allocated for the UI until the end of the frame I can put them all in an arena and reuse the whole block of memory next frame.

From [Eskil Steenberg](https://www.quelsolaar.com) I wanted [Marshal](https://unravel.org), [Seduce](https://www.youtube.com/watch?v=oDulGQnjsDQ) and [Dependable C](https://dependablec.org). I like the idea of sticking to a small subset of C so I can still compile the code a few years from now. The other 2 gave me an idea for [another experiment](/posts/marshal_raylib_ui/). If the data in Marshal already tells me the name, type and range of a variable, how much more information do I need to draw a Seduce style dial for it ?

[Bret Victor](https://worrydream.com/LearnableProgramming) was on the list for [direct manipulation](https://worrydream.com/LadderOfAbstraction). I have no idea what value to put in `jump_speed` to get the player on a particular ledge. I'd much rather drag the jump arc up to the ledge and let the computer figure out the number. You can [try this in Delve](/posts/delve/).

For **Carson Gross** I asked for [The Grug Brained Developer](https://grugbrain.dev) and the [htmx essays](https://htmx.org/essays). It's easy enough to get the AI to add another layer of code. I'd like to get it to leave one out occasionally. I particularly like [locality of behaviour](https://htmx.org/essays/locality-of-behaviour). If I want to know what a button does I'd rather read the HTML for the button than look for its id in a bunch of JavaScript files.

## Semantic compression

I'd rather have the AI write the code for digging a hole than design a terrain editor just in case I might want one later. The [rule in the generated skill](https://github.com/saftacatalinmihai/handmade-style/blob/ad0da2b5c72d8a96c082c59bb26d2a30841caddd/SKILL.md#L30-L31) is to wait until I need to do the same thing a second time. At that point I can see which part of the code I can reuse.

As it happens, in [Delve](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L732-L751) I have a function for digging a round hole. It goes through the tiles in a circle, skips the bedrock and for the rest does this:

```c
world_tile_set(game, x, y, TK_AIR);
```

I took that function and the 2 functions for getting and setting a tile out of the game and asked [Claude Code](https://code.claude.com/docs/en/overview) to add a round brush for painting dirt or stone. I used Claude Opus 5.5 (medium effort) in 2 fresh sessions, one with the [skill](https://github.com/saftacatalinmihai/handmade-style/tree/ad0da2b5c72d8a96c082c59bb26d2a30841caddd) and one without.

Without the skill it left `world_circle_carve` alone and wrote another loop for `world_circle_paint`.

With the skill it renamed the original function to `world_circle_paint` and passed in the type of tile instead of hardcoding `TK_AIR`. So what was left of the function for digging holes ?

```c
world_circle_paint(game, center_x,
                   center_y, radius,
                   TK_AIR);
```

I particularly like the comment it added above `world_circle_carve`:

> Carving is painting with air: same disk test, same bedrock rule.

Both versions passed the same 24 tests. In this example the file grew by 4 lines with the skill and 24 without it, ignoring comments and empty lines. I didn't time either version.

{{< post-media "ai-experiments/handmade-trial.zip" >}}
[The prompts, both versions of the code and the tests](/ai-experiments/handmade-trial.zip) (zip)

To install the skill with the [skills CLI](https://github.com/vercel-labs/skills):

```sh
npx skills add \
  saftacatalinmihai/handmade-style -g
```

It's also bundled with the Marshal UI and multiplayer skills (plus their single-header C libraries) in [libs-and-skills](https://github.com/saftacatalinmihai/libs-and-skills):

```sh
npx skills add \
  saftacatalinmihai/libs-and-skills -g
```