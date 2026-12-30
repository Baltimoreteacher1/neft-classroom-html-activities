/* Short synthesized sounds. Nothing is created until a student turns sound on. */
export function createSound(){
	let ac=null,out=null,hiss=null;
	const tone=(f,at,len,vol=.2,type="sine",to=f)=>{
		const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+at;
		o.type=type;
		o.frequency.setValueAtTime(f,t);
		o.frequency.exponentialRampToValueAtTime(to,t+len);
		v.gain.setValueAtTime(.0001,t);
		v.gain.exponentialRampToValueAtTime(vol,t+.012);
		v.gain.exponentialRampToValueAtTime(.0001,t+len);
		o.connect(v).connect(out);
		o.start(t);
		o.stop(t+len+.03);
	};
	const air=(at,len,vol,from,to,q=1.2)=>{
		const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain(),t=ac.currentTime+at;
		s.buffer=hiss;
		f.type="bandpass";
		f.Q.value=q;
		f.frequency.setValueAtTime(from,t);
		f.frequency.exponentialRampToValueAtTime(to,t+len);
		v.gain.setValueAtTime(.0001,t);
		v.gain.linearRampToValueAtTime(vol,t+len*.35);
		v.gain.exponentialRampToValueAtTime(.0001,t+len);
		s.connect(f).connect(v).connect(out);
		s.start(t);
		s.stop(t+len);
	};
	const run=(notes,gap,vol,type)=>notes.forEach((n,i)=>{tone(n,i*gap,.34,vol,type);tone(n*2,i*gap,.2,vol*.3)});
	const FX={
		aim:()=>tone(520,0,.06,.06,"triangle",640),
		tap:()=>tone(330,0,.09,.12,"triangle",440),
		fly:()=>{air(0,.75,.5,300,2600);run([523,659,784,1047],.075,.16,"triangle")},
		miss:()=>{tone(260,0,.26,.16,"sine",190);air(.02,.35,.18,700,260)},
		charge:()=>{tone(160,0,.42,.14,"sawtooth",720);air(0,.42,.2,400,3000,4)},
		hit:()=>{tone(150,0,.3,.4,"sine",52);air(0,.22,.45,1800,240);run([659,988],.07,.14,"triangle")},
		land:()=>{tone(140,0,.2,.42,"sine",60);tone(880,.05,.16,.1,"triangle");tone(1318,.12,.24,.1,"triangle")},
		special:()=>run([784,988,1175,1568],.06,.12,"sine"),
		finale:()=>{run([392,523,659,784,1047],.12,.17,"triangle");[523,659,784].forEach((n)=>tone(n,.66,1.3,.1,"triangle"));air(.6,1.2,.2,800,4200)},
	};
	return{
		get on(){return Boolean(ac)&&ac.state!=="suspended"&&!out.muted},
		async set(on){
			if(on&&!ac){
				ac=new(window.AudioContext||window.webkitAudioContext)();
				out=ac.createGain();
				out.gain.value=.55;
				const limit=ac.createDynamicsCompressor();
				out.connect(limit).connect(ac.destination);
				hiss=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
				const d=hiss.getChannelData(0);
				for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
			}
			if(!ac)return;
			out.muted=!on;
			await(on?ac.resume():ac.suspend()).catch(()=>{});
		},
		play(name){if(ac&&!out.muted&&ac.state==="running")FX[name]()},
		destroy(){ac?.close().catch(()=>{});ac=null},
	};
}
