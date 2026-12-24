"""List visual differences from parity-smoke screenshots, based on differing pixels."""
from PIL import Image,ImageChops
from pathlib import Path
import sys
n=0
for ref in sorted(Path(sys.argv[1]).glob('*-solid.png')):
 im=Image.open(ref).convert('RGB')
 for other in ['angular','react']:
  target=ref.with_name(ref.name.replace('-solid.png',f'-{other}.png'))
  if not target.is_file(): continue
  n+=1
  candidate=Image.open(target).convert('RGB')
  if im.size!=candidate.size:
   print(f'{target.stem}: geometry {im.size} != {candidate.size}')
   continue
  delta=ImageChops.difference(im,candidate)
  # max RGB channel; suppression of tiny raster antialias noise only
  severity=ImageChops.lighter(ImageChops.lighter(*delta.split()[:2]),delta.split()[2])
  count=sum(severity.histogram()[9:])
  if count: print(f'{target.stem}: {count/(im.width*im.height):.2%} ({count} pixels)')
print(f'{n} separate comparisons')
