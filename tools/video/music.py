import numpy as np
from scipy import signal
from scipy.io.wavfile import write
r=48000
x=np.zeros((r*16,2))
rng=np.random.default_rng(21)
def tspan(d):return np.arange(int(d*r))/r
def tone(phase):return np.sin(2*np.pi*phase)
def f(n):return 440*2**((n-69)/12)
def add(start,s,pan=0):
 p=int(start*r)
 if p>=len(x):return
 sl=x[p:p+len(s)]
 sl+=s[:len(sl),None]*np.sqrt([1-pan,1+pan])
def noise(t,frq):
 return signal.sosfilt(signal.butter(2,frq,fs=r,btype='bandpass',output='sos'),rng.normal(size=len(t)))
def keys(st,n,v,pan):
 t=tspan(.85)
 phase=t*f(n)
 s=v*(tone(phase+.22*tone(phase*2)*np.exp(-15*t))+.18*tone(2.004*phase)+.09*tone(3*phase))*(1-np.exp(-450*t))*np.exp(-6*t)
 add(st,s,pan);add(st+.375,s*.22,-pan);add(st+.75,s*.09,pan)
for bar,(root,chord) in enumerate([(30,[54,57,61,68]),(26,[54,57,61,64]),(33,[52,56,59,61]),(28,[52,56,59,66]),(30,[54,57,61,68]),(26,[54,57,61,64]),(28,[52,56,59,66]),(30,[54,57,61,68])]):
 a=bar*2
 for j,n in enumerate(chord):
  t=tspan(2.12);h=t*f(n);env=(1-np.exp(-6*t))*np.clip((2.12-t)*4,0,1)*(.65+.35*np.sin(2*np.pi*t)**2)
  add(a,(tone(h)+tone(.997*h)+.32*tone(h*2))*.029*env,(-1)**j*.6)
 for k,idx in enumerate([0,2,3,1,2,0,3,2]):
  if bar==7 and k>3:break
  if k in [0,3,5,6] or bar in (2,4,5): keys(a+k*.25,chord[idx]+12,.095 if k in [0,3,6] else .06,.45*(-1)**k)
 for k in [0,.75,1.25,1.75]:
  if bar==7 and k>.75:break
  t=tspan(.47 if k==0 else .213);p=t*f(root+(12 if k==1.75 else 0))
  add(a+k,.27*np.tanh(tone(p)+.45*tone(2*p)+.11*tone(3*p))*(1-np.exp(-90*t))*np.minimum(1,(t[-1]-t)*18)*np.exp(-1.8*t))
for i in range(32):
 a=i/2
 if i>=30:break
 if i!=25 and (i%2==0 or 4<=i<24):
  t=tspan(.38);add(a,.62*tone(t*49+2.7*(1-np.exp(-49*t)))*np.exp(-10*t))
 if i%2 and i!=25:
  t=tspan(.24);add(a,.27*noise(t,[1100,8400])*(np.exp(-19*t)+.7*np.exp(-80*(t%.011))*(t<.034))+.115*tone(198*t)*np.exp(-32*t))
 for j in [0,1]:
  t=tspan(.15);add(a+.25*j,noise(t,[7000,15800])*.105*np.exp(-(42 if j else 105)*t),.32*(-1)**i)
for a in [3,6,8.75,12.5]:
 t=tspan(.76);add(a-.42,noise(t,[500,4600])*.135*np.hanning(len(t))**3)
for a,n in [(0,78),(.125,81),(.25,85),(6,85),(6.09,90),(8.7,81),(8.79,85),(12.5,80),(12.625,83),(12.75,88),(14,78),(14.125,81),(14.25,85),(14.5,90)]:keys(a,n,.118,0)
x=np.tanh(x*1.52)*.88*np.clip((16-np.arange(len(x))/r)*1.35,0,1)[:,None]
write('beat.wav',r,(x*32767).astype('int16'))
