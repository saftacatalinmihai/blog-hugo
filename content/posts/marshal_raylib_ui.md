---
title: "Marshal UI in Raylib"
date: 2026-12-17T16:00:27+02:00
draft: false
tags:
  - AI experiments
---

I wanted to see how close I could get to replicating [Eskil Steenberg](https://www.quelsolaar.com/)'s UI (Seduce) in [Raylib](https://www.raylib.com/) using AI.

In the demo you have some polygons moving in a circle. Say you want to change the radius of the circle. You can `Ctrl + Right Click` on the circle and use a dial to change the radius. The further away you move the mouse from the center of the dial the finer the adjustment.

Or... just drag the circle to the size you want.

{{< post-media "ai-experiments/orbit.png" "ai-experiments/orbit.mp4" "ai-experiments/max-dial.png" >}}
{{< wasm-demo "marshal" >}}

Try `Ctrl + Right Click` on the center of the circle. You'll need a mouse for the dials.

In both cases you change the same `orbit_radius` variable. I'm using Eskil's Marshal library which also stores the type of the variable, the min and max values etc. Based on this information I can generate the UI. For an enum for example, instead of a dial you get a pie menu with the possible values.

What happens if you reach the maximum value and you still want a bigger circle ?

Well... there's a smaller dial for changing the maximum value.

{{< figure src="/ai-experiments/max-dial.png" alt="The MAX dial expanded on top of the orbit radius control" width="384" >}}

Github [Repo](https://github.com/saftacatalinmihai/unravel-marshal-ui)
