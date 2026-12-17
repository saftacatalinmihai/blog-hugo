---
title: "Handmade style - an AI skill"
date: 2026-12-17T15:58:48+02:00
draft: false
tags:
  - AI experiments
---

In the [LCARS post](/posts/lcars_journal/) I mentioned some of the programming practices from the Handmade community that I try to follow when I write code myself.

Well... seeing that lately the AI is doing a lot of the writing, I thought I might as well give it the same recommendations, hoping it will write better code.

So I put together a [skill](https://github.com/saftacatalinmihai/handmade-style) with ideas from Casey Muratori, Ryan Fleury, Eskil Steenberg etc.

One thing I noticed is that with Casey Muratori's idea of [semantic compression](https://caseymuratori.com/blog_0015) the AI seems to write less code. When I ask it to add a feature it tries to reuse some of the code that's already there.

Well... I tried to come up with a small example for this post.

In [Delve](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L732-L751) I have a function for digging a round hole. It goes through the tiles in a circle, skips the bedrock and for the rest does this:

```c
world_tile_set(game, x, y, TK_AIR);
```

I took that function and the 2 functions for getting and setting a tile out of the game and asked Claude Code to add a round brush for painting dirt or stone. I used Claude Opus 5.5 (medium effort) in 2 fresh sessions, one with the [skill](https://github.com/saftacatalinmihai/handmade-style/tree/ad0da2b5c72d8a96c082c59bb26d2a30841caddd) and one without.

Without the skill it left `world_circle_carve` alone and wrote another loop for `world_circle_paint`.

With the skill it renamed the original function to `world_circle_paint` and passed in the type of tile instead of hardcoding `TK_AIR`. So what was left of the function for digging holes ?

```c
world_circle_paint(game, center_x,
                   center_y, radius,
                   TK_AIR);
```

I particularly like the comment it added above `world_circle_carve`:

> Carving is painting with air: same disk test, same bedrock rule.

Both versions passed the same 24 tests. In this example the file grew by 4 lines with the skill and 24 without it, ignoring comments and empty lines.

{{< post-media "ai-experiments/handmade-trial.zip" >}}
[The prompts, both versions of the code and the tests](/ai-experiments/handmade-trial.zip) (zip)

To install the skill:

```sh
npx skills add \
  saftacatalinmihai/handmade-style -g
```
