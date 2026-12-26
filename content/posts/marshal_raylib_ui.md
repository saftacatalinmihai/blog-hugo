---
title: "Marshal UI in Raylib"
date: 2026-12-17T16:00:27+02:00
draft: false
tags:
  - AI experiments
---

I wanted to see how close I could get to [Eskil Steenberg](https://www.quelsolaar.com)'s UI. I used AI to generate the C code for my version of the controls in [Raylib](https://www.raylib.com) and for the demo below.

The inspiration was [Seduce](https://www.youtube.com/watch?v=oDulGQnjsDQ), Eskil's 3D UI toolkit. In his [article on designing user interfaces](https://www.quelsolaar.com/technology/seduce.html) he makes a distinction I like. If I'm installing a program I want to be able to figure out the UI the first time I use it. If I'm going to spend 8 hours a day using the program I'm more interested in how fast I can use it once I've learned it.

Take his example of the cut tool. If it's the 5th item in a menu I still have to look for it. If it's up and to the left of the mouse I can just make that movement. And since the menu pops up where I clicked I can do it anywhere on the screen.

Raylib is a C library for making games. I used it for the [LCARS text editor](/posts/lcars_texted/) as well. Apart from opening a window and handling the mouse and keyboard it has [functions for drawing](https://www.raylib.com/examples.html) circles, lines, text etc. You can see how the AI used those to draw [the controls](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal_raylib_ui.h#L1-L20). You can compare it with [Eskil's code](https://github.com/quelsolaar/MergeSource/blob/4211128f9ec116c68aad76971af6bb929d17f194/s_widget_radial.c).

In the demo you have some polygons moving in a circle. Say you want to change the radius of the circle. `Ctrl + Right Click` on the center and use the `orbit_radius` dial. Turn it close to the center for a rough adjustment. Move the mouse further out and the same movement will give you a [much finer adjustment](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal_raylib_ui.h#L287-L306).

Or... just drag the circle to the size you want.

{{< post-media "ai-experiments/orbit.png" "ai-experiments/orbit.mp4" "ai-experiments/max-dial.png" >}}
{{< wasm-demo "marshal" >}}

You'll need a mouse for the dials. Drag the circle and then open the dial again.

## What does Marshal have to do with this ?

[Marshal](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal.h) is a C library Eskil wrote for [Unravel](https://unravel.org). It lets you store data in a binary file along with a description of the data. So even if I didn't have the source code for the demo I could open the file with Marshal and find out there's a variable called [orbit_radius](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal_raylib_demo.c#L276-L281), it's a float, the default is 140 and the range is 42 to 260.

Well... that's pretty much what I need to know to draw a dial for it. The [code that draws the dial](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal_raylib_ui.h#L705-L745) doesn't know what an orbit is. It asks Marshal for the name of the variable, its value and its limits.

If instead of a float I have an enum like [shape_mode](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal_raylib_demo.c#L253-L260), Marshal can tell me what the options are (Orbs, Blades, Stars and Rings) so I can [make a pie menu](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal_raylib_ui.h#L810-L842) out of them.

When I [drag the circle](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal_raylib_demo.c#L1204-L1206) I set `orbit_radius` to the distance from the mouse to the center of the circle, within the same limits. The dial reads the same variable so I don't have to tell it I moved the circle.

What happens if you reach the maximum value and you still want a bigger circle ?

Well... there's a [smaller dial for changing the maximum value](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal_raylib_ui.h#L778-L809).

{{< figure src="/ai-experiments/max-dial.png" alt="The MAX dial expanded on top of the orbit radius control" width="384" >}}

Try lowering `MAX` and dragging the circle again. The [code for dragging](https://github.com/saftacatalinmihai/unravel-marshal-ui/blob/a12961d7388c04c097039d598d1b5b2124cb59ee/marshal_raylib_demo.c#L423-L443) asks Marshal for the limits as well, so you can't drag past the new maximum.

I ended up using this UI in [Delve](/posts/delve/). The single-header UI and its agent skill are also packaged alongside the Handmade style and `marshal_stream.h` multiplayer library in [libs-and-skills](https://github.com/saftacatalinmihai/libs-and-skills).

[Source code on GitHub](https://github.com/saftacatalinmihai/unravel-marshal-ui) · [Single-header libs & skills](https://github.com/saftacatalinmihai/libs-and-skills)