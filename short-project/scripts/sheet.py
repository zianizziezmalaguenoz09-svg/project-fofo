import sys
from PIL import Image
out=sys.argv[1]; fr=sys.argv[2:]
ims=[Image.open(f"out/stills/s_{f}.jpg") for f in fr]
w,h=ims[0].size; s=0.62
tw,th=int(w*s),int(h*s)
sh=Image.new("RGB",(tw*len(ims),th))
for i,im in enumerate(ims): sh.paste(im.resize((tw,th)),(i*tw,0))
sh.save(out,quality=85)
