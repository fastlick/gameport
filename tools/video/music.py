import numpy as np,json
from scipy.io import wavfile
from scipy.signal import resample_poly
R=48000
t=np.arange(R*30)/R
m=t*0
v=m.copy()
rng=np.random.default_rng(42)
def sin(x):return np.sin(2*np.pi*x)
for j,key in enumerate([38,34,41,36,38,34,41,36,38,38]):
 x=t[:R*min(4,30-j*3)]
 a=m[j*R*3:j*R*3+len(x)]
 f=440*2**((key-69)/12)
 for r in [1,2,3,4.005,6]:
  a+=.037/np.sqrt(r)*sin(f*r*x+.08*sin(.25*x))*np.minimum(1,x*3)*np.minimum(1,4-x)
 for k in range(8):
  y=x-k*.375
  a+=.027*sin(f*[4,6,9,8,12,9,8,6][k]*y)*np.exp(-5*abs(y))*np.clip(y*100,0,1)
  if k%4==0 or j in (6,7,8) and k%2==0:a+=.11*sin(52*y-1.8*np.exp(-38*abs(y)))*np.exp(-11*abs(y))*np.clip(y*500,0,1)
for s in [0,2.25,6,9,12,14.25,17.25,18.75,21,24.75,26.4]:
 x=t-s
 m+=.1*sin(41*x)*np.exp(-5*abs(x))+.07*np.convolve(rng.normal(size=len(t)),np.ones(14)/14,'same')*np.exp(-6*abs(x))
for j,(s,*_) in enumerate(json.load(open('words.json'))):
 r,w=wavfile.read(str(j)+'.wav')
 w=resample_poly(w.astype(float),R,r)
 i=round(s*R)
 w=w[:len(v)-i]; v[i:i+len(w)]=w/max(abs(w))*.81
 m*=1-.45*np.clip(np.minimum(t-s+.12,s+len(w)/R+.24-t)*7,0,1)
m*=np.clip((30-t)*.85,0,1)
mix=np.stack([m+v,np.roll(m,430)*.84+m*.16+v],1)
wavfile.write('mix.wav',R,(np.tanh(mix*1.33)*31000).astype('int16'))
