import cv2, numpy as np, sys
base=cv2.imread(sys.argv[1]); src=cv2.imread(sys.argv[2]); out_p=sys.argv[3]
# source landmarks
sL=(245,340); sR=(470,320); sN=(390,555); sM=(390,640)
# target landmarks
tL=(625,739); tR=(687,743); tN=(655,780); tM=(655,800)
S=np.float32([sL,sR,sN,sM]); T=np.float32([tL,tR,tN,tM])
M,_=cv2.estimateAffinePartial2D(S,T,method=cv2.LMEDS)
print('affine\n',M)
H,W=base.shape[:2]
ws=cv2.warpAffine(src,M,(W,H),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
cx,cy=(tL[0]+tR[0])/2,(tL[1]+tR[1])/2
ecx,ecy=cx,cy+ (tM[1]-cy)*0.52
ax,ay=(tR[0]-tL[0])*0.95,(tM[1]-cy)*1.28
mask=np.zeros((H,W),np.uint8)
cv2.ellipse(mask,(int(ecx),int(ecy)),(int(ax),int(ay)),0,0,360,255,-1)
core=cv2.erode(mask,np.ones((5,5),np.uint8))
alpha=cv2.GaussianBlur(mask,(0,0),5).astype(np.float32)/255.
labw=cv2.cvtColor(ws,cv2.COLOR_BGR2LAB).astype(np.float32); labb=cv2.cvtColor(base,cv2.COLOR_BGR2LAB).astype(np.float32)
m=core>0
for ch in range(3):
    mu_w,sd_w=labw[:,:,ch][m].mean(),labw[:,:,ch][m].std()+1e-3
    mu_b,sd_b=labb[:,:,ch][m].mean(),labb[:,:,ch][m].std()+1e-3
    labw[:,:,ch]=np.clip((labw[:,:,ch]-mu_w)*(0.6+0.4*sd_b/sd_w)+mu_b,0,255)
wf=cv2.cvtColor(np.clip(labw,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
res=np.clip(wf*alpha[:,:,None]+base.astype(np.float32)*(1-alpha[:,:,None]),0,255).astype(np.uint8)
cv2.imwrite(out_p,res)
print('wrote',out_p,'ellipse',ecx,ecy,ax,ay)
