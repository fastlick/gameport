import json, wave, os, shutil
from piper import PiperVoice,SynthesisConfig
from scipy.io import wavfile
from subprocess import run
voice=PiperVoice.load(os.environ['VOICE_MODEL'])
lines=json.load(open('lines.json'))
starts=[.35,3.35,5.65,9.7,12.65,15.15,17.55,20.65,23.55,26.6] if os.environ['GAME_ID']=='red-dead-redemption-2' else [.25]+[3.25+i*23.35/(len(lines)-2) for i in range(len(lines)-1)]
json.dump(list(zip(starts,lines)),open('words.json','w'))
for i,line in enumerate(lines):
 s=line.replace('GamePort','Gêm Po').replace('1899','một nghìn tám trăm chín mươi chín')
 name=str(i)+'.wav'
 with wave.open(name,'wb') as w:
  voice.synthesize_wav(s,w,syn_config=SynthesisConfig(length_scale=1.46))
 r,a=wavfile.read(name)
 limit=(starts+[30])[i+1]-starts[i]-.16
 if not len(a): raise ValueError('Empty voice')
 speed=len(a)/r/limit
 if speed>1:
  run(['ffmpeg','-loglevel','error','-y','-i',name,'-af',f'atempo={speed*1.03}','tmp.wav'],check=True)
  shutil.move('tmp.wav',name)
