/* The canvas stage: size, frame loop, quality steps, tweens, camera shake and particles.
   Everything here is decoration. The run never waits on a frame, so a paused stage cannot block an answer. */
const{sin,cos,min,max}=Math;
import{rng}from"./run.mjs";

export const TAU=Math.PI*2;
export const clamp=(v,a,b)=>min(b,max(a,v));
export const lerp=(a,b,k)=>a+(b-a)*k;
export const ease={
	out:(k)=>1-(1-k)**3,
	in:(k)=>k*k*k,
	inOut:(k)=>(k<.5?4*k**3:1-(-2*k+2)**3/2),
	back:(k)=>1+2.4*(k-1)**3+1.4*(k-1)**2,
};
export const rgba=(hex,a)=>{
	const n=parseInt(hex.slice(1),16);
	return`rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;
};
export const mix=(a,b,k)=>{
	const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),
	ch=(s)=>Math.round(lerp((x>>s)&255,(y>>s)&255,k));
	return`#${((1<<24)|(ch(16)<<16)|(ch(8)<<8)|ch(0)).toString(16).slice(1)}`;
};

export function layer(w,h,scale,paint){
	const c=document.createElement("canvas");
	c.width=max(1,Math.ceil(w*scale));
	c.height=max(1,Math.ceil(h*scale));
	const g=c.getContext("2d");
	g.scale(scale,scale);
	paint(g,w,h);
	return c;
}

const glows=new Map();
/** Soft round light, drawn once per colour. */
export function glow(color){
	if(!glows.has(color)){
		glows.set(color,layer(64,64,1,(g)=>{
			const f=g.createRadialGradient(32,32,0,32,32,32);
			f.addColorStop(0,rgba(color,1));
			f.addColorStop(.25,rgba(color,.55));
			f.addColorStop(.6,rgba(color,.14));
			f.addColorStop(1,rgba(color,0));
			g.fillStyle=f;
			g.fillRect(0,0,64,64);
		}));
	}
	return glows.get(color);
}
export function light(g,color,x,y,r,a=1,stretch=1){
	if(a<=.01||r<=0)return;
	g.save();
	g.globalCompositeOperation="lighter";
	g.globalAlpha*=min(1,a);
	g.drawImage(glow(color),x-r,y-r*stretch,r*2,r*2*stretch);
	g.restore();
}

const QUALITY=[2,1.5,1.1,.85,.65,.5],
MAX_BITS=170;

export function createStage(canvas,root){
	const g=canvas.getContext("2d",{alpha:false}),rand=rng(77),bits=[];
	let tweens=[];
	const timers=new Set();
	let raf=0,last=0,step=0,slow=0,count=0,onScreen=true,draw=null,dirty=0,resized=()=>{};
	const stage={
		g,rand,w:0,h:0,t:0,calm:false,shake:0,frames:0,
		get lite(){return step>=2},
		get running(){return raf!==0},
		get scale(){return min(window.devicePixelRatio||1,1.5)},
		onResize(fn){resized=fn},
		/** A calm stage draws only while something changes. */
		poke(ms=60){dirty=max(dirty,performance.now()+ms);wake()},
		show(fn){draw=fn;stage.poke(400)},
		tween(ms,fn,curve=ease.out,delay=0){
			const time=stage.calm?min(ms,260):ms;
			tweens.push({at:-(stage.calm?0:delay),ms:time,fn,curve});
			stage.poke(time+delay+80);
		},
		after(ms,fn){
			const id=setTimeout(()=>{timers.delete(id);fn()},ms);
			timers.add(id);
			return id;
		},
		clear(){
			timers.forEach(clearTimeout);
			timers.clear();
			tweens=[];
			bits.length=0;
			stage.shake=0;
		},
		bit(b){
			if(stage.calm||(stage.lite&&rand()<.4))return;
			if(bits.length>=MAX_BITS)bits.shift();
			bits.push({vx:0,vy:0,g:0,drag:.985,age:0,life:1,size:6,rot:0,vr:0,kind:"glow",...b});
		},
		burst(x,y,n,colors,power=260,more={}){
			for(let i=0;i<n;i++){
				const a=more.up?(rand()-.5)*1.9-TAU/4:rand()*TAU,v=power*(.35+rand()*.75);
				stage.bit({x,y,vx:cos(a)*v,vy:sin(a)*v,size:5+rand()*9,life:.6+rand()*.7,color:colors[Math.floor(rand()*colors.length)],...more});
			}
		},
		confetti(x,y,n,colors,power=420){
			for(let i=0;i<n;i++)stage.burst(x,y,1,colors,power,{up:1,g:420,drag:.975,kind:"bit",life:1.6+rand()*1.4,rot:rand()*TAU,vr:(rand()-.5)*12});
		},
		drawBits(){
			for(const b of bits){
				const k=b.age/b.life,a=k<.12?k/.12:1-(k-.12)/.88;
				if(b.kind==="bit"){
					g.save();
					g.translate(b.x,b.y);
					g.rotate(b.rot);
					g.scale(1,cos(b.rot*1.7));
					g.globalAlpha=min(1,a*2.2);
					g.fillStyle=b.color;
					g.fillRect(-b.size/2,-b.size/3,b.size,b.size*.66);
					g.restore();
				}else if(b.kind==="puff"){
					g.globalAlpha=a*(b.alpha??.4);
					const r=b.size*(1+k*1.8);
					g.drawImage(glow(b.color),b.x-r,b.y-r,r*2,r*2);
					g.globalAlpha=1;
				}else if(b.kind==="ring"){
					g.globalAlpha=a;
					g.strokeStyle=b.color;g.lineWidth=5*(1-k)+1;g.beginPath();
					g.arc(b.x,b.y,b.size*(.2+ease.out(k)),0,TAU);
					g.stroke();
					g.globalAlpha=1;
				}else light(g,b.color,b.x,b.y,b.size*(1.5-k*.7),a);
			}
		},
		resize(){
			const box=root.getBoundingClientRect(),w=Math.round(root.clientWidth||box.width),
			h=Math.round(root.clientHeight||box.height);
			if(!w||!h)return false;
			const dpr=min(window.devicePixelRatio||1,QUALITY[step]),moved=w!==stage.w||h!==stage.h,
			cw=Math.round(w*dpr),
			ch=Math.round(h*dpr);
			if(canvas.width!==cw||canvas.height!==ch){
				canvas.width=cw;
				canvas.height=ch;
			}
			stage.w=w;
			stage.h=h;
			if(moved)resized();
			stage.poke(120);
			return true;
		},
		destroy(){
			stage.clear();
			cancelAnimationFrame(raf);
			raf=0;
			draw=null;
			watch.disconnect();
			seen.disconnect();
			document.removeEventListener("visibilitychange",wake);
		},
	};

	function frame(now){
		raf=0;
		if(!draw||document.hidden||!onScreen||!stage.w){last=0;return}
		const gap=last?now-last:16;
		last=now;
		const dt=clamp(gap/1000,.001,.05);
		// Slow frames drop the drawing size. It never climbs back, so it cannot flicker.
		if(gap<400){count+=1;if(gap>24)slow+=gap>45?2:1}
		if(count>=24){
			if(slow>13&&step<5){
				// Skip sizes above the screen's own.
				const own=window.devicePixelRatio||1;
				while(step<4&&QUALITY[step+1]>=own)step+=1;
				step=min(5,step+(slow>34?2:1));
				stage.resize();
			}
			count=0;
			slow=0;
		}
		if(!stage.calm)stage.t+=dt;
		stage.frames+=1;
		const live=tweens;
		tweens=[];
		for(const tw of live){
			tw.at+=dt*1000;
			if(tw.at>=0)tw.fn(tw.curve(clamp(tw.at/tw.ms,0,1)));
			if(tw.at<tw.ms)tweens.push(tw);
		}
		for(let i=bits.length-1;i>=0;i-=1){
			const b=bits[i];
			b.age+=dt;
			if(b.age>=b.life){bits.splice(i,1);continue}
			const drag=b.drag**(dt*60);
			b.vx*=drag;
			b.vy=b.vy*drag+b.g*dt;
			b.x+=b.vx*dt;
			b.y+=b.vy*dt;
			b.rot+=b.vr*dt;
		}
		const s=canvas.width/stage.w;
		g.setTransform(s,0,0,s,0,0);
		g.globalAlpha=1;
		g.globalCompositeOperation="source-over";
		if(stage.shake>.2&&!stage.calm){
			g.translate(sin(now/17)*stage.shake,cos(now/23)*stage.shake*.7);
			stage.shake*=.9**(dt*60);
		}
		draw(g,dt,stage.t);
		if(!stage.calm||now<dirty||tweens.length)raf=requestAnimationFrame(frame);
		else last=0;
	}
	function wake(){
		if(!raf&&draw&&!document.hidden&&onScreen)raf=requestAnimationFrame(frame);
	}
	const watch=new ResizeObserver(()=>{if(stage.resize())wake()});
	watch.observe(root);
	const seen=new IntersectionObserver((list)=>{
		onScreen=list[list.length-1].isIntersecting;
		wake();
	});
	seen.observe(root);
	document.addEventListener("visibilitychange",wake);
	return stage;
}
