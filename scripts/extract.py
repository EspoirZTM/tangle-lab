"""Optional refresh of mathematical data from original sources. Run from project root."""
from pathlib import Path
import pymupdf, json, math, re, urllib.request
d=pymupdf.open('../paper/Tangled Tangles.pdf')
cases=[]
for j in [6,7]:
 for g in d[j].get_drawings():
  if len(g['items'])<100:continue
  word=''
  for _,p,q,*_ in g['items']:
   angle=math.atan2(p.y-q.y,q.x-p.x)
   word+='ENWS'[round((angle-math.pi/4)/(math.pi/2))%4]
  assert word.count('N')==word.count('S') and word.count('E')==word.count('W')
  cases.append(word)
cases.sort(key=lambda w:len(w)==308)
Path('src/cases.json').write_text(json.dumps(cases,indent=2))
fonts={}
for n in [52,56]:
 h=urllib.request.urlopen('https://erikdemaine.org/fonts/tangle/font%d.js'%n,timeout=20).read().decode()
 fonts[n]=dict(re.findall(r"\b([A-Z]): '([^']+)'",h))
 assert len(fonts[n])==26
# The original 56-series H has only 52 links. Add one right terminal.
fonts[56]['H']='*-*___*-*;__|___|__;__*___*__;__|___|__;__*-*-*__;__|___|__;__*___*__;__|___|__;*-*___*__'
Path('src/fonts.json').write_text(json.dumps(fonts,indent=2))
