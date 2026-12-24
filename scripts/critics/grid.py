# Many pictures in one, to look at them at once: python3 grid.py <name> <per row> 'p1_*' 'p2_*'
import os, sys, tempfile; from PIL import Image, ImageDraw
B=os.path.join(os.environ.get('CRITICS_DIR') or os.path.join(tempfile.gettempdir(),'critics'),'pictures')+'/'; out=sys.argv[1]; n=int(sys.argv[2]); fs=sys.argv[3:]
import glob
fs=[os.path.basename(m)[:-4] for f in fs for m in sorted(glob.glob(B+f+'.png'))]
ims=[Image.open(B+f+'.png').convert('RGB') for f in fs]; rows=[ims[i:i+n] for i in range(0,len(ims),n)]
W=Image.new('RGB',(max(sum(m.width+8 for m in r) for r in rows),sum(max(m.height for m in r)+22 for r in rows)),'white'); d=ImageDraw.Draw(W); y=0; k=0
for r in rows:
    x=0
    for m in r: d.text((x+4,y+4),fs[k],fill='red'); W.paste(m,(x,y+20)); x+=m.width+8; k+=1
    y+=max(m.height for m in r)+22
W.save(B+out+'.png'); print(W.size)
