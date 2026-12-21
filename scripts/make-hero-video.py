#!/usr/bin/env python3
"""Renders the interim hero video from PCCP's own event photographs (originals in assets-src/news, gitignored).
Slow zoom and pan per photo with crossfades; 1280x720, no audio. Replace public/assets/video/hero.mp4 with real client footage when supplied.
Usage (from repo root): python3 scripts/make-hero-video.py"""
import os, subprocess
os.chdir("assets-src/news")
srcs = ["launch-hero.jpg",
        "strengthening-polish-philippine-business-ties-pccp-delegation-visits-malolos-bulacan/03.jpg",
        "poland-philippines-it-business-summit-2025/04.jpg",
        "strengthening-polish-philippine-business-ties-pccp-delegation-visits-malolos-bulacan/01.jpg",
        "poland-philippines-it-business-summit-2025/03.jpg"]
D, FADE = 150, 30  # frames at 25 fps: 6 s per photo, 1.2 s crossfade
pans = ["'iw/2-(iw/zoom/2)'", f"'(iw-iw/zoom)*on/{D}'", f"'(iw-iw/zoom)*(1-on/{D})'", "'iw/2-(iw/zoom/2)'", f"'(iw-iw/zoom)*on/{D}'"]
fc = [f"[{i}:v]scale=2560:-2,zoompan=z='min(1.0+on*0.0007,1.12)':d={D}:x={pans[i]}:y='ih/2-(ih/zoom/2)':s=1280x720:fps=25,setsar=1,format=yuv420p[v{i}]" for i in range(len(srcs))]
prev = "v0"
for i in range(1, len(srcs)):
    fc.append(f"[{prev}][v{i}]xfade=transition=fade:duration={FADE/25}:offset={(D-FADE)*i/25}[x{i}]"); prev = f"x{i}"
cmd = ["ffmpeg", "-y", "-loglevel", "error"]
for s in srcs: cmd += ["-i", s]
cmd += ["-filter_complex", ";".join(fc), "-map", f"[{prev}]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-profile:v", "high", "-movflags", "+faststart", "-pix_fmt", "yuv420p", "../../public/assets/video/hero.mp4"]
subprocess.run(cmd, check=True)
