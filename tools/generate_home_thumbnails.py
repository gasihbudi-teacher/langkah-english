#!/usr/bin/env python3
"""Generate original, locally stored editorial-style homepage thumbnail artwork."""
from pathlib import Path
import math

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "home-thumbnails"
W, H = 640, 360

PALETTES = {
    "grammar-words": ("#172c3a", "#35566a", "#f2bd84"),
    "sentence-structure": ("#2a243d", "#51466e", "#e8b78d"),
    "tenses": ("#17353a", "#376b69", "#e8b879"),
    "agreement": ("#3a2836", "#6b4655", "#e9bd8d"),
    "questions": ("#25344b", "#4a607c", "#e9c17e"),
    "grammar-patterns": ("#392c36", "#704957", "#e6b28b"),
    "reading-strategies": ("#203b3a", "#426c61", "#e6c48b"),
    "descriptive-reading": ("#30404c", "#5e7480", "#e4b48b"),
    "recount": ("#45342c", "#765746", "#e5bf84"),
    "critical-reading": ("#263143", "#4b5c76", "#e2b28a"),
    "academic-vocabulary": ("#352d48", "#63547b", "#e7c18c"),
    "reading-bridge": ("#213e4b", "#426c7a", "#e8c28c"),
    "science-evidence": ("#1f3940", "#3c6870", "#e3bc83"),
    "social-data": ("#29394a", "#536d7b", "#e9bd87"),
    "inference": ("#332c43", "#5b4f70", "#e7bb89"),
    "narrative": ("#3d2c32", "#76505a", "#f0c27d"),
    "exposition": ("#3d3430", "#6d5b4b", "#e9bd8a"),
    "compare-arguments": ("#293d3e", "#4d6b68", "#e8c18a"),
    "argumentative-assessment": ("#3c303c", "#70536b", "#e9bd87"),
    "reference-finding": ("#2a3c4c", "#526d7b", "#e8c28d"),
    "main-idea": ("#3a3441", "#6a5c70", "#e9c18d"),
    "functional-language": ("#243b4b", "#496a7b", "#e8bd86"),
    "grammar-assessment": ("#3a2e35", "#6b4b55", "#e8bb87"),
    "text-details": ("#253b3b", "#4a6b64", "#e8c38b"),
    "writer-purpose": ("#3a3545", "#655a75", "#e9bd8a"),
}

def book(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <path d="M0 34 Q47 8 94 33 L94 153 Q47 126 0 151Z" fill="#f3eadb" stroke="#d4c5ae" stroke-width="4"/>
      <path d="M94 33 Q142 8 188 34 L188 151 Q142 126 94 153Z" fill="#e7dac5" stroke="#cbb99f" stroke-width="4"/>
      <path d="M94 34 L94 153" stroke="#b9a58b" stroke-width="4"/>
      <path d="M15 57 Q50 42 78 55 M15 78 Q48 63 78 76 M15 99 Q48 84 78 97 M111 56 Q145 42 173 56 M111 78 Q145 64 173 78 M111 99 Q145 85 173 99" fill="none" stroke="#8c9a9a" stroke-width="4" stroke-linecap="round" opacity=".68"/>
      <path d="M150 34 L166 42 L166 118 L150 108Z" fill="{accent}" opacity=".9"/>
    </g>'''

def notebook(x, y, s=1, accent="#e8bd86", tilt=0):
    return f'''<g transform="translate({x} {y}) rotate({tilt}) scale({s})" filter="url(#shadow)">
      <rect x="0" y="0" width="164" height="202" rx="12" fill="#e9dfcf" stroke="#c8b9a6" stroke-width="4"/>
      <rect x="14" y="0" width="18" height="202" fill="{accent}" opacity=".92"/>
      {''.join(f'<circle cx="23" cy="{22+i*28}" r="4.5" fill="#263340"/>' for i in range(6))}
      <path d="M48 45 H143 M48 75 H143 M48 105 H143 M48 135 H132 M48 165 H120" stroke="#7c8b8d" stroke-width="4" stroke-linecap="round" opacity=".72"/>
      <path d="M48 27 H112" stroke="#b57c69" stroke-width="7" stroke-linecap="round"/>
    </g>'''

def pencil(x1, y1, x2, y2, color="#e8bd86", width=17):
    length = math.hypot(x2-x1, y2-y1)
    angle = math.degrees(math.atan2(y2-y1, x2-x1))
    return f'''<g transform="translate({x1} {y1}) rotate({angle})" filter="url(#shadow)">
      <rect x="0" y="{-width/2}" width="{length-18:.1f}" height="{width}" rx="{width/2}" fill="{color}" stroke="#26313c" stroke-width="3"/>
      <path d="M{length-18:.1f} {-width/2} l18 {width/2} l-18 {width/2}Z" fill="#d6c4a6" stroke="#26313c" stroke-width="3"/>
      <path d="M{length-8:.1f} -3 l8 3 l-8 3Z" fill="#28333c"/>
      <path d="M8 {-width/2} v{width}" stroke="#fff" stroke-width="3" opacity=".3"/>
    </g>'''

def clock(x, y, r=72, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y})" filter="url(#shadow)">
      <circle r="{r+9}" fill="#18242e" opacity=".35"/>
      <circle r="{r}" fill="#eee4d3" stroke="#c9b99f" stroke-width="7"/>
      <circle r="{r-12}" fill="none" stroke="{accent}" stroke-width="4" stroke-dasharray="4 12" opacity=".9"/>
      <path d="M0 0 V{-r*.52} M0 0 L{r*.43} {r*.26}" stroke="#314451" stroke-width="8" stroke-linecap="round"/>
      <circle r="8" fill="{accent}"/>
    </g>'''

def magnifier(x, y, r=54, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) rotate(-18)" filter="url(#shadow)">
      <circle r="{r}" fill="#dce3df" fill-opacity=".12" stroke="#e8e0d2" stroke-width="12"/>
      <circle r="{r-12}" fill="{accent}" fill-opacity=".12" stroke="{accent}" stroke-width="3"/>
      <path d="M{r*.68} {r*.68} L{r+55} {r+55}" stroke="#e8e0d2" stroke-width="19" stroke-linecap="round"/>
      <path d="M{r*.72} {r*.72} L{r+49} {r+49}" stroke="#9c7967" stroke-width="7" stroke-linecap="round"/>
    </g>'''

def bubble(x, y, w=130, h=78, accent="#e8bd86", tail="left"):
    tail_path = f'M28 {h-3} L12 {h+22} L54 {h-3}' if tail == "left" else f'M{w-52} {h-3} L{w-12} {h+22} L{w-26} {h-3}'
    return f'''<g transform="translate({x} {y})" filter="url(#shadow)">
      <path d="M14 0 H{w-14} Q{w} 0 {w} 14 V{h-14} Q{w} {h} {w-14} {h} H14 Q0 {h} 0 {h-14} V14 Q0 0 14 0Z" fill="#f0e7d9" stroke="#cbbca7" stroke-width="4"/>
      <path d="{tail_path}" fill="#f0e7d9" stroke="#cbbca7" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="{w*.32}" cy="{h*.5}" r="6" fill="{accent}"/><circle cx="{w*.5}" cy="{h*.5}" r="6" fill="{accent}"/><circle cx="{w*.68}" cy="{h*.5}" r="6" fill="{accent}"/>
    </g>'''

def tile(x, y, w=74, h=74, accent="#e8bd86", rotate=0):
    return f'''<g transform="translate({x} {y}) rotate({rotate} {w/2} {h/2})" filter="url(#shadow)">
      <rect width="{w}" height="{h}" rx="12" fill="#f0e7d9" stroke="#c9baa6" stroke-width="4"/>
      <rect x="10" y="10" width="{w-20}" height="{h-20}" rx="7" fill="{accent}" opacity=".85"/>
      <path d="M{w*.3} {h*.5} H{w*.7} M{w*.5} {h*.3} V{h*.7}" stroke="#263441" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    </g>'''

def chart(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <rect width="184" height="148" rx="13" fill="#eee5d7" stroke="#c7b9a6" stroke-width="4"/>
      <path d="M28 22 V120 H160" fill="none" stroke="#596a70" stroke-width="4" stroke-linecap="round"/>
      <rect x="46" y="82" width="20" height="38" rx="4" fill="{accent}"/>
      <rect x="80" y="60" width="20" height="60" rx="4" fill="#87b8aa"/>
      <rect x="114" y="36" width="20" height="84" rx="4" fill="#b7a0c9"/>
      <path d="M40 70 Q82 10 151 31" fill="none" stroke="#b87d69" stroke-width="5" stroke-linecap="round" stroke-dasharray="7 8"/>
    </g>'''

def stack_books(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <g transform="rotate(-7 90 140)"><rect x="8" y="103" width="180" height="46" rx="8" fill="#d6a27e" stroke="#29343c" stroke-width="4"/><path d="M28 114 V140 M42 114 V140" stroke="#f0dfc9" stroke-width="4"/></g>
      <g transform="rotate(5 100 92)"><rect x="0" y="56" width="194" height="48" rx="8" fill="{accent}" stroke="#29343c" stroke-width="4"/><path d="M22 68 V92 M36 68 V92" stroke="#f0dfc9" stroke-width="4"/></g>
      <g transform="rotate(-3 92 42)"><rect x="24" y="6" width="158" height="48" rx="8" fill="#789a91" stroke="#29343c" stroke-width="4"/><path d="M45 17 V43 M59 17 V43" stroke="#f0dfc9" stroke-width="4"/></g>
    </g>'''

def calendar(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <rect width="150" height="164" rx="14" fill="#eee5d8" stroke="#c9baa5" stroke-width="4"/>
      <path d="M0 48 H150" stroke="{accent}" stroke-width="35"/>
      <path d="M38 0 V25 M112 0 V25" stroke="#f4eadb" stroke-width="9" stroke-linecap="round"/>
      {''.join(f'<rect x="{28+(i%3)*42}" y="{70+(i//3)*34}" width="18" height="18" rx="4" fill="{["#7da99e","#d6a27e","#9e91b8"][i%3]}"/>' for i in range(9))}
    </g>'''

def globe(x, y, r=72, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y})" filter="url(#shadow)">
      <circle r="{r}" fill="#6b9a9c" stroke="#e8e0d2" stroke-width="7"/>
      <path d="M-56 -30 Q-27 -61 -4 -40 L8 -13 L-13 0 L-28 29 L-54 18Z M22 -51 L54 -36 L43 -5 L22 7 L16 -17Z M4 20 L35 23 L51 49 L23 61 L2 43Z" fill="#e6c38e" opacity=".95"/>
      <ellipse rx="{r*.43}" ry="{r}" fill="none" stroke="#e8e0d2" stroke-width="3" opacity=".7"/>
      <path d="M{-r} 0 H{r} M{-r*.85} {-r*.48} Q0 {-r*.22} {r*.85} {-r*.48} M{-r*.85} {r*.48} Q0 {r*.22} {r*.85} {r*.48}" fill="none" stroke="#e8e0d2" stroke-width="3" opacity=".7"/>
    </g>'''

def lantern(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <path d="M58 8 Q58 -12 78 -12 Q98 -12 98 8" fill="none" stroke="#e8e0d2" stroke-width="7"/>
      <path d="M38 28 H118 L108 147 Q78 171 48 147Z" fill="#d7a36e" stroke="#26343e" stroke-width="5"/>
      <path d="M48 43 H108 L101 137 Q78 151 55 137Z" fill="#f4d59a" opacity=".9"/>
      <path d="M78 50 C52 78 65 105 78 116 C92 102 104 78 78 50Z" fill="#fff0c5"/>
      <path d="M35 28 H121 M44 149 H112" stroke="#e8e0d2" stroke-width="7" stroke-linecap="round"/>
    </g>'''

def signpost(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <path d="M94 30 V185" stroke="#e8e0d2" stroke-width="12" stroke-linecap="round"/>
      <path d="M18 42 H170 L190 69 L170 96 H18Z" fill="{accent}" stroke="#29343c" stroke-width="4"/>
      <path d="M40 112 H158 L178 138 L158 164 H40Z" fill="#86a99d" stroke="#29343c" stroke-width="4"/>
      <path d="M57 69 H134 M77 138 H145" stroke="#29343c" stroke-width="6" stroke-linecap="round"/>
    </g>'''

def pin_map(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <path d="M22 45 L93 12 L169 44 L165 153 L91 188 L17 153Z" fill="#e9dfce" stroke="#c6b7a3" stroke-width="4"/>
      <path d="M93 12 L91 188 M22 45 L17 153 M169 44 L165 153" fill="none" stroke="#9aa6a0" stroke-width="4"/>
      <path d="M45 71 Q76 53 95 82 T147 90 M38 125 Q75 108 110 133" fill="none" stroke="#87a99d" stroke-width="7" stroke-linecap="round"/>
      <path d="M108 49 C81 49 77 78 108 111 C139 78 135 49 108 49Z" fill="{accent}" stroke="#29343c" stroke-width="4"/>
      <circle cx="108" cy="73" r="9" fill="#29343c"/>
    </g>'''

def newspaper(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) rotate(-5 100 90) scale({s})" filter="url(#shadow)">
      <rect x="0" y="0" width="190" height="174" rx="5" fill="#eee6d8" stroke="#c9bba7" stroke-width="4"/>
      <path d="M18 20 H172" stroke="{accent}" stroke-width="9"/>
      <path d="M18 43 H82 M18 56 H82 M18 69 H82 M18 82 H82 M18 95 H82 M18 108 H82" stroke="#7d8b8a" stroke-width="4" stroke-linecap="round"/>
      <rect x="98" y="42" width="74" height="64" rx="3" fill="#91a9a0"/>
      <path d="M105 94 L125 72 L140 84 L155 61 L167 94Z" fill="#d9bd91"/>
      <path d="M98 120 H172 M18 128 H82 M18 141 H82 M98 141 H172 M98 154 H172" stroke="#7d8b8a" stroke-width="4" stroke-linecap="round"/>
    </g>'''

def checklist(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <rect x="14" y="12" width="160" height="190" rx="13" fill="#eee5d7" stroke="#c9b9a3" stroke-width="4"/>
      <rect x="58" y="0" width="72" height="28" rx="8" fill="{accent}" stroke="#29343c" stroke-width="4"/>
      {''.join(f'<rect x="34" y="{52+i*36}" width="18" height="18" rx="4" fill="#87a99b"/><path d="M39 {61+i*36} l5 5 l9 -12" fill="none" stroke="#243640" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 {61+i*36} H148" stroke="#82908e" stroke-width="5" stroke-linecap="round"/>' for i in range(4))}
    </g>'''

def balance(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <path d="M100 20 V168 M55 168 H145" stroke="#e8e0d2" stroke-width="10" stroke-linecap="round"/>
      <path d="M30 54 H170 M100 30 L30 54 M100 30 L170 54" stroke="{accent}" stroke-width="7" stroke-linecap="round"/>
      <path d="M30 54 L5 116 Q30 140 55 116Z M170 54 L145 116 Q170 140 195 116Z" fill="#e9dfd0" stroke="#29343c" stroke-width="4"/>
      <path d="M5 116 H55 M145 116 H195" stroke="#e8e0d2" stroke-width="5"/>
    </g>'''

def timeline(x, y, s=1, accent="#e8bd86"):
    return f'''<g transform="translate({x} {y}) scale({s})" filter="url(#shadow)">
      <path d="M15 96 H225" stroke="#e8e0d2" stroke-width="8" stroke-linecap="round"/>
      {''.join(f'<circle cx="{35+i*90}" cy="96" r="17" fill="{[accent,"#88b3a7","#c69eaf"][i]}" stroke="#f0e7d9" stroke-width="5"/><path d="M{35+i*90} 65 V34" stroke="#e8e0d2" stroke-width="4" stroke-linecap="round"/><rect x="{4+i*90}" y="0" width="62" height="28" rx="8" fill="#eee5d8" opacity=".92"/>' for i in range(3))}
    </g>'''

def scene_svg(name, shapes):
    bg1, bg2, accent = PALETTES[name]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{bg1}"/><stop offset="1" stop-color="{bg2}"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="{accent}" stop-opacity=".35"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient>
    <linearGradient id="desk" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#17232d" stop-opacity=".05"/><stop offset="1" stop-color="#101820" stop-opacity=".55"/></linearGradient>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="7" result="blur"/><feOffset dy="8" result="offset"/><feComponentTransfer in="offset"><feFuncA type="linear" slope=".25"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <pattern id="grain" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="3" cy="5" r="1" fill="#fff" opacity=".11"/><circle cx="21" cy="19" r=".8" fill="#fff" opacity=".08"/><path d="M28 4 l3 2" stroke="#fff" opacity=".06"/></pattern>
  </defs>
  <rect width="640" height="360" fill="url(#bg)"/>
  <circle cx="500" cy="72" r="235" fill="url(#glow)"/>
  <circle cx="104" cy="310" r="175" fill="{accent}" opacity=".055"/>
  <path d="M0 275 Q158 236 320 277 T640 252 V360 H0Z" fill="url(#desk)"/>
  <path d="M0 277 Q158 238 320 280 T640 254" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>
  <g fill="none" stroke="#fff" stroke-opacity=".09"><path d="M32 56 H156 M32 68 H104 M500 290 H602"/><circle cx="580" cy="64" r="3"/><circle cx="602" cy="82" r="2"/><circle cx="54" cy="238" r="3"/></g>
  {shapes}
  <rect width="640" height="360" fill="url(#grain)" opacity=".42"/>
</svg>'''

SCENES = {
"grammar-words": lambda: book(210,118,.95)+tile(112,70,68,68,"#e4ad7b",-9)+tile(445,92,74,74,"#89b3a6",8)+pencil(385,280,520,195,"#d8a16f",15),
"sentence-structure": lambda: notebook(112,70,.94,"#d6a278",-8)+tile(375,68,76,76,"#e5bd86",6)+tile(468,150,68,68,"#8bb6a8",-7),
"tenses": lambda: clock(320,150,88,"#e7bc82")+calendar(438,96,.75,"#d69b75")+timeline(75,265,.78,"#e7bc82"),
"agreement": lambda: balance(220,76,.95,"#e6b98a")+tile(74,72,70,70,"#87b4a5",-6)+tile(450,178,70,70,"#dca47b",7),
"questions": lambda: bubble(120,82,142,78,"#e7bb83","left")+bubble(350,65,150,88,"#8db3a8","right")+clock(310,245,48,"#8db3a8"),
"grammar-patterns": lambda: signpost(218,48,.9,"#e2b28b")+book(52,178,.62,"#e2b28b")+pencil(430,290,550,190,"#8db3a8",14),
"reading-strategies": lambda: book(175,145,.9,"#e4bd84")+magnifier(430,115,57,"#e4bd84")+tile(85,80,62,62,"#8db5a7",-9),
"descriptive-reading": lambda: pin_map(365,90,.9,"#e7b987")+book(90,185,.72,"#8cb4a8"),
"recount": lambda: timeline(170,110,1.05,"#e6bd86")+calendar(75,70,.72,"#8fb1a6")+pencil(425,288,535,195,"#d9a27b",15),
"critical-reading": lambda: newspaper(120,78,.94,"#e7bb85")+magnifier(438,158,51,"#8db3a7"),
"academic-vocabulary": lambda: stack_books(160,132,.95,"#e6b987")+tile(420,75,74,74,"#8bb3a6",6)+tile(492,170,62,62,"#d69d78",-7),
"reading-bridge": lambda: book(205,145,.78,"#e8bf8c")+timeline(55,80,.75,"#8bb6a7")+tile(455,70,62,62,"#d8a47d",8),
"science-evidence": lambda: chart(345,90,.98,"#e8bb83")+magnifier(180,175,48,"#8cb5a8")+tile(90,70,58,58,"#d69e7b",8),
"social-data": lambda: chart(220,85,1.18,"#e6bd85")+globe(490,210,57,"#e6bd85"),
"inference": lambda: magnifier(330,145,68,"#e6b989")+notebook(115,95,.76,"#8cb4a8",-8)+tile(475,74,60,60,"#d99d7a",7),
"narrative": lambda: lantern(285,95,.95,"#edc27d")+book(85,190,.65,"#8bb2a7")+stack_books(440,235,.55,"#d6a078"),
"exposition": lambda: notebook(115,80,.88,"#dba57d",-7)+pencil(390,280,525,158,"#e7bd86",16)+tile(435,70,66,66,"#8bb4a6",8),
"compare-arguments": lambda: newspaper(82,105,.74,"#e7bc86")+newspaper(375,90,.74,"#8db5a7")+balance(250,72,.55,"#e7bc86"),
"argumentative-assessment": lambda: notebook(100,82,.78,"#d9a37b",-7)+checklist(380,82,.8,"#8cb4a8")+pencil(315,282,420,190,"#e7bd86",13),
"reference-finding": lambda: book(105,150,.8,"#8eb3a7")+magnifier(425,130,61,"#e7bd86")+tile(440,245,60,60,"#d79e78",-6),
"main-idea": lambda: book(205,142,.92,"#e8bd85")+magnifier(430,105,42,"#8bb4a7"),
"functional-language": lambda: bubble(110,75,145,82,"#e7bd85","left")+bubble(355,90,145,82,"#8db5a7","right")+tile(290,235,64,64,"#d9a27b",8),
"grammar-assessment": lambda: checklist(235,78,1.0,"#e5b987")+pencil(430,280,540,165,"#8bb4a7",15),
"text-details": lambda: newspaper(135,92,.92,"#8cb4a8")+magnifier(455,174,45,"#e7bd85"),
"writer-purpose": lambda: notebook(135,92,.9,"#d9a37b",-6)+bubble(400,78,130,78,"#8db4a7","right")+pencil(415,280,530,175,"#e7bd85",14),
}

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, draw in SCENES.items():
        (OUT / f"{name}.svg").write_text(scene_svg(name, draw()), encoding="utf-8")
    print(f"Generated {len(SCENES)} homepage thumbnail illustrations in {OUT}")

if __name__ == "__main__":
    main()
