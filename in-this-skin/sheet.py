import sys; from PIL import Image
fs=sys.argv[2:]; cols=7; w,h=230,409
S=Image.new('RGB',(cols*w,((len(fs)+cols-1)//cols)*h))
for i,f in enumerate(fs): S.paste(Image.open(f).resize((w,h)),((i%cols)*w,(i//cols)*h))
S.save(sys.argv[1],quality=88)
