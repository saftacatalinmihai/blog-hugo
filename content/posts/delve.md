---
title: "Delve - a multiplayer Terraria clone"
date: 2026-12-17T16:01:01+02:00
draft: false
tags:
  - AI experiments
---

I had the AI make a [Terraria](https://terraria.org/) clone in C using Raylib and the [Marshal UI](/posts/marshal_raylib_ui/) from the previous post.

One use case for the UI - how high should the player be able to jump ? I have no idea what value to give `jump_speed` but I know I want to be able to jump on a particular ledge. So you can hold `Alt` and drag up from the player to the height you want and it computes the jump speed for you.

{{< post-media "ai-experiments/jump-arc.png" "ai-experiments/jump-arc.mp4" >}}
{{< rawhtml >}}
<video controls muted playsinline preload="none" width="752" height="552"
       style="display:block;max-width:100%;height:auto;margin:auto"
       poster="/ai-experiments/jump-arc.png" aria-label="Dragging the jump arc in Delve and checking jump speed in the player settings">
  <source src="/ai-experiments/jump-arc.mp4" type="video/mp4">
  <a href="/ai-experiments/jump-arc.mp4">Watch the jump height demo</a>
</video>
{{< /rawhtml >}}

*In the video I set the height to 6.2 tiles. `Ctrl + Right Click` on the player and you can see what I should have put in `jump_speed` - 26.01.*

This time I also used Marshal for the game state.

For auto saving, on the desktop I just [mmap](https://man7.org/linux/man-pages/man2/mmap.2.html) the Marshal file and use that memory directly in the game. So when you dig a hole you are actually digging a hole in the save file.

{{< post-media "ai-experiments/resume.png" >}}
{{< figure src="/ai-experiments/resume.png" alt="Delve showing Continuing run with the player at the bottom of the hole" title="Closed the game, opened it again... still in the hole 🕳️" >}}

Of course if the game crashes half way through updating a frame you also end up with half a frame saved. For this particular case there's a snapshot taken once a second to fall back on.

For multiplayer I'm using the same Marshal game state to keep the players in sync. If I dig a hole you should also be able to fall in it.

Github [Repo](https://github.com/saftacatalinmihai/delve)
