"""Compare complete live specimen rasters with Solid at the same width and theme.
Returns detailed metrics even for differences; use --strict to fail any mismatch.
Pixels with max RGB difference <=8 are separately reported as raster noise.
"""
from pathlib import Path
from PIL import Image, ImageChops
import sys,json
root=Path(sys.argv[1]); result={}
for mode in ('react','angular'):
  rows=[]
  for ref in sorted(root.glob('*-solid.png')):
    p=ref.with_name(ref.name.replace('-solid.png','-'+mode+'.png'))
    if not p.exists():continue
    a=Image.open(ref).convert('RGB'); b=Image.open(p).convert('RGB')
    w=max(a.width,b.width); h=max(a.height,b.height)
    a0=a.size; b0=b.size
    def pad(im):
      field=Image.new('RGB',(w,h),(22,22,25));field.paste(im,((w-im.width)//2,(h-im.height)//2));return field
    ch=ImageChops.difference(pad(a),pad(b)); channels=ch.split(); hist=ImageChops.lighter(ImageChops.lighter(channels[0],channels[1]),channels[2]).histogram();diff=sum(hist[9:]); tiny=sum(hist[1:9]);
    rows.append({'specimen':ref.name[:-10],'reference':a0,'compared':b0,'different':diff,'tiny':tiny,'frac':round(diff/(w*h),5)})
  rows.sort(key=lambda t:(t['frac'],t['different']),reverse=True);result[mode]=rows;print(mode,len(rows),'exact',sum(not r['different'] and not r['tiny'] and r['reference']==r['compared'] for r in rows),'over1%',sum(r['frac']>.01 for r in rows));print('\n'.join(f"{r['specimen']}: {r['frac']:.1%} {r['reference']} vs {r['compared']}" for r in rows if r['frac']>.003 or r['reference']!=r['compared']))
(root/'visual-diff.json').write_text(json.dumps(result,indent=2))
if '--strict' in sys.argv and any(r['different'] or r['reference']!=r['compared'] for rows in result.values() for r in rows):sys.exit(1)
