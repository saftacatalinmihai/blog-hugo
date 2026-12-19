---
title: "Raylib LCARS Elbow designer"
date: 2026-03-18T18:19:44+02:00
description: "Interactive Star Trek LCARS elbow designer built in C and Raylib, running in the browser via WebAssembly. Part 1 of a series on building a personal LCARS app."
tags:
  - lcars
images: 
  - "/lcars-elbow.png"
seo:
  images: 
    - "/lcars-elbow.png"
---

## [LCARS](https://en.wikipedia.org/wiki/LCARS) Elbow designer in [Raylib](https://www.raylib.com/)

{{< rawhtml >}}
    <canvas id="canvas" style="
        max-width: 100%;
        max-height: 100%;
        display: block;"></canvas>

<script>
// Configuration for the Emscripten module
var Module = {
    canvas: document.getElementById('canvas'),
    print: function(text) {
        document.getElementById('output').innerHTML += text + "<br>";
    },
    locateFile: function(path, prefix) {
        return 'https://public.mihai-safta.dev/' + path;
    }
};
</script>
<!-- Load the generated JS wrapper -->
<script src="/lcars.js"></script>
{{< /rawhtml >}}

Just a fun little project for designing LCARS elbows.
Click 'd' key for debug view.
Code: <https://github.com/saftacatalinmihai/lcars/blob/main/lcars.c>

---

**Next in the LCARS series:** [Part 2: Raylib LCARS Frame](/posts/lcars_frame/) · [Part 3: LCARS Text Editor](/posts/lcars_texted/) · [Part 4: Voice Recognition & UI Editing](/posts/lcars_voice/) · [Part 5: Software for One — My Star Trek Computer](/posts/lcars_journal/)
