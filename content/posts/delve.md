---
title: "Delve - a multiplayer Terraria clone"
date: 2026-12-17T16:01:01+02:00
draft: false
tags:
  - AI experiments
---

I used AI to generate the C code for Delve, my multiplayer [Terraria](https://terraria.org) clone. I wanted to try out the [Marshal UI](/posts/marshal_raylib_ui/) from the previous post in an actual game, so I asked the AI to use it with [Raylib](https://www.raylib.com).

In that demo you could change the radius of a circle. Well... the player in Delve has a lantern. Hold `Alt` and drag the edge of the light to see more or less of the cave. Same idea.

The jump was a bit more interesting. How high should the player be able to jump ? I have no idea what value to give `jump_speed` but I know I want to be able to jump on a particular ledge. So you can hold `Alt` and drag up from the player to the height you want and [it computes the jump speed](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L3097-L3118) for you using the current gravity.

{{< post-media "ai-experiments/jump-arc.png" "ai-experiments/jump-arc.mp4" >}}
{{< wasm-demo "delve" >}}

Click **Play Delve** (or [open it full-screen](https://delve.mihai-safta.dev/)) to join the shared pilot mine. The number next to your player ID tells you how many people are online; the shared world is saved across server restarts. **Stop** leaves the mine.

`A` / `D` to move, `Space` to jump, left click to dig. On a phone, use the left stick to move and push up to jump. Aim the right stick to mine or attack. Prefer your own world? [Play solo](https://delve.mihai-safta.dev/?solo) to keep your save in this browser.

*In the video I set the height to 6.2 tiles. `Ctrl + Right Click` on the player and you can see what I should have put in `jump_speed` - 26.01.*

## From a dial to a jump

I used the [same header file](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/vendor/marshal/marshal_raylib_ui.h) for the UI. I just had to decide [which variables to show depending on where I clicked](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L3035-L3075). `Ctrl + Right Click` on the player and I can change the gravity, jump speed, how far I can reach with the pickaxe etc. Do the same on the ground and I get the settings for generating the world.

The dial that edited `orbit_radius` in the demo doesn't need to know anything about jumping. For `jump_speed` the AI generated [a row in a table](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L273-L295) with the name, type, default (19 tiles/second), range (6 to 40) and a description.

I use that table to [create the settings](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L318-L338) in [Marshal](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal.h), a C library that stores the description of the data along with the data itself. The UI reads the description to figure out what control to draw. Every frame the game [reads the values into a C struct](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L398-L424).

So whether I used the dial or dragged the jump arc, by the time I press `Space` the [code for jumping](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L1188-L1198) is the same:

```c
player->vy = -config->jump_speed;
```

## Saving the game

How fast I can dig is a setting. Which block of stone I'm digging through and how far I've got with it are part of the game state. This time I used Marshal for both.

If you look at [what I save](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L3206-L3296) you'll find `mine_x`, `mine_y` and `mine_progress` in there along with the inventory, the player's position etc. The [map](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L3308-L3317) is an array of bytes, one for each tile. When I [finish digging](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L1510-L1530) the game replaces the tile with `TK_AIR` and leaves a piece of stone for me to pick up.

On the desktop I [mmap](https://man7.org/linux/man-pages/man2/mmap.2.html) the [save file](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L3503-L3521). I [check that the types and offsets in the file match the C structs](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L3435-L3463) and [point](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L3466-L3490) `game->tiles`, `game->player`, `game->pickups` etc. directly into that memory. So when you dig a hole you are actually digging a hole in the save file.

{{< post-media "ai-experiments/resume.png" >}}
{{< figure src="/ai-experiments/resume.png" alt="Delve showing Continuing run with the player at the bottom of the hole" title="Closed the game, opened it again... still in the hole 🕳️" >}}

Of course if the game crashes after removing the stone but before adding the pickup I might lose my stone. I [mark the frame as open](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L3584-L3604) while the game updates. If it's still open when I load the file I try to use the [last good snapshot](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/README.md#saved-run-close-and-reopen) instead. By default the game takes one every second.

## Multiplayer

Say I dig a tunnel and you join the game a bit later. I have pretty much the same problem as when I close the game and open it again. Generating the world with the same seed will give you the same mountain, minus the tunnel.

This is where Marshal came in very handy. I'd already described the tiles, enemies and pickups for the save file. I used that same game state to keep the players in sync. I don't need the history of every swing of the pickaxe to find out what's in the mountain now.

Take the block of stone I dug out. That tile should now be air on your map as well as mine. But where's the stone ? It might be [lying on the ground](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L3271-L3296) for you to pick up or it might already be [in my inventory](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L1554-L1568). I needed that information even for single player. Otherwise I could pick up the same stone every time I loaded the game.

Some things I can leave out. If I [put a torch on the wall](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L1478-L1498) you need to know where I put it. I don't have to tell you what color every tile in the cave is now. Your game can [work out which part of the cave it lights up](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L1736-L1773) just as mine does when I load a saved game.

And since [the collision code](https://github.com/saftacatalinmihai/delve/blob/73c254886593e9e4599981cae370a42259632690/src/game.c#L713-L730) looks at the same tiles, if I dig a hole you should also be able to fall in it.

I also extracted the reusable LAN replication and delta codec into a single-header C library ([`marshal_stream.h`](https://github.com/saftacatalinmihai/libs-and-skills/blob/main/libs/marshal_stream/marshal_stream.h)) with its own agent skill in [libs-and-skills](https://github.com/saftacatalinmihai/libs-and-skills).

[Source code on GitHub](https://github.com/saftacatalinmihai/delve)