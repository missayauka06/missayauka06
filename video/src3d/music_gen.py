import numpy as np, wave
SR=44100; DUR=43.6; N=int(SR*DUR); t=np.arange(N+SR*3)/SR
BPM=100; beat=60/BPM; bar=4*beat
def hz(m): return 440*2**((m-69)/12)
def lp(x,fc):  # one-pole lowpass, twice
    a=np.exp(-2*np.pi*fc/SR); y=np.empty_like(x); s=0.0
    for _ in range(2):
        s=0.0
        for i in range(len(x)): s=(1-a)*x[i]+a*s; y[i]=s
        x=y.copy()
    return y
# chords (midi): Cmaj7, G/B, Am7, Fmaj7  -> warm, positive
CH=[[48,55,64,71],[47,55,62,67],[45,52,60,67],[41,53,60,64]]
M=len(t); pad=np.zeros(M); arp=np.zeros(M); bass=np.zeros(M); drums=np.zeros(M)
rng=np.random.default_rng(1)
nb=int(np.ceil(DUR/bar))
for b in range(nb):
    ch=CH[b%4]; t0=b*bar; i0=int(t0*SR); i1=min(M,int((t0+bar+0.4)*SR))
    tt=t[i0:i1]-t0; env=np.minimum(1,tt/0.6)*np.exp(-np.maximum(0,tt-bar)/0.15)
    for m in ch:
        for d in (-0.08,0.08):
            f=hz(m+12)*(1+d/100)
            pad[i0:i1]+=env*(2*((tt*f)%1)-1)*0.05
    # bass root
    f=hz(ch[0]-12)
    for k in range(4):
        s=int((t0+k*beat)*SR); e=min(M,s+int(beat*0.95*SR)); u=t[s:e]-t[s]
        bass[s:e]+=np.sin(2*np.pi*f*u)*np.exp(-u*2.2)*0.35
    # arpeggio 8ths, soft pluck
    seq=[ch[0]+24,ch[1]+24,ch[2]+24,ch[3]+24,ch[2]+24,ch[1]+24,ch[2]+24,ch[3]+24]
    for k,m in enumerate(seq):
        s=int((t0+k*beat/2)*SR); e=min(M,s+int(0.6*SR)); u=t[s:e]-t[s]; f=hz(m)
        arp[s:e]+=(np.sin(2*np.pi*f*u)+0.3*np.sin(4*np.pi*f*u))*np.exp(-u*7)*0.12
    # drums from bar 2
    if b>=1:
        for k in range(4):
            s=int((t0+k*beat)*SR)
            if k in (0,2):
                e=min(M,s+int(0.35*SR)); u=t[s:e]-t[s]
                drums[s:e]+=np.sin(2*np.pi*(50+90*np.exp(-u*30))*u)*np.exp(-u*9)*0.5
            if k in (1,3):
                e=min(M,s+int(0.18*SR)); u=t[s:e]-t[s]
                drums[s:e]+=rng.standard_normal(e-s)*np.exp(-u*22)*0.10
            for h in (0.5,):
                s2=int((t0+(k+h)*beat)*SR); e=min(M,s2+int(0.05*SR)); u=t[s2:e]-t[s2]
                n=rng.standard_normal(e-s2); n=n-np.concatenate([[0],n[:-1]])
                drums[s2:e]+=n*np.exp(-u*80)*0.05
pad=lp(pad,1400)
mix=(pad+arp+bass+drums)[:N]; t=t[:N]
fade=np.minimum(1,t/1.5)*np.clip((DUR-t)/2.5,0,1)
mix*=fade; mix/=np.max(np.abs(mix))*1.1
st=np.stack([mix,np.roll(mix,int(0.012*SR))*0.95],1)
w=wave.open('/tmp/claude-0/s/697179615057/scratchpad/music/bg.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((st*32767).astype('<i2').tobytes()); w.close(); print('ok')
