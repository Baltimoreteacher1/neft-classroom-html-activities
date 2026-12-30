/* A living world: sliding layers, props rushing past, light and dust. */
const{sin}=Math;
import{rng}from"./run.mjs";
import{TAU,clamp,glow,layer,light,mix,rgba}from"./stage.mjs";
import{fade,paintSky,pen,rect,ridge}from"./land.mjs";
import{PROPS,paintPatch}from"./props.mjs";

const FAR=15,
FOG=[0,.36,.7];

export function createScenery(stage,W){
	const shaft=layer(64,128,1,(g)=>{
		rect(g,fade(g,0,128,["#e1fff2e6","#e1fff200"]),0,0,64,128);
		g.globalCompositeOperation="destination-in";
		rect(g,fade(g,0,0,["#00000000","#000","#00000000"],0,64),0,0,64,128);
	});
	let flat=null,sky,ground,front,ridges,sprites,patches,motes,shade,w,h,hor,built="";
	const rand=rng(W.id.length*991+W.id.charCodeAt(0)),
	items=Array.from({length:22},(_,i)=>({z:1+(i/22)*FAR,side:i%2?1:-1,x:2+rand()*6,kind:i%W.props.length,s:.75+rand()*.6})),
	spots=Array.from({length:40},(_,i)=>({z:.7+(i/40)*FAR,x:(rand()-.5)*15,s:.6+rand()}));

	function build(horizon){
		const key=`${stage.w}x${stage.h}x${horizon.toFixed(2)}`;
		if(key===built)return;
		built=key;
		flat=null;
		({w,h}=stage);
		hor=h*horizon;
		const s=stage.scale,r=rng(4242+W.id.length),wide=w*1.2;
		sky=layer(wide,h,s,(g)=>paintSky(g,wide,h,hor,W,r));
		const reach=clamp(h,420,640);
		ridges=W.ridges.map(([type,color,amp],i)=>{
			const a=reach*amp,tall=a*1.35;
			return{
				img:layer(wide,tall,s,(g)=>ridge(g,type,wide,tall,a,color,W.haze,r)),
				y:hor-tall+3+i*2,tall,depth:.18+i*.2,
			};
		});
		ground=layer(8,h-hor+4,1,(g,gw,gh)=>{
			const dark=mix(W.ground[1],"#0a1d2c",.3);
			rect(g,fade(g,0,gh,[mix(W.haze,W.ground[0],.5),W.ground[0],mix(W.ground[0],W.ground[1],.7),W.ground[1],dark]),0,0,gw,gh);
		});
		sprites=W.props.map((name,i)=>FOG.map((fog)=>layer(200,240,1.2,(g)=>{
			PROPS[name](g,rng(31+i*7));
			g.globalCompositeOperation="source-atop";
			rect(g,fade(g,0,240,[rgba(W.haze,fog*.85),rgba(W.haze,Math.min(1,fog*1.15+.06))]),0,0,200,240);
		})));
		patches=[layer(128,64,1,(g)=>paintPatch(g,W.patch[0],W.patch[1],W.patch[2]))];
		shade=layer(w,h,.25,(g)=>{
			const v=g.createRadialGradient(w/2,h*.46,Math.min(w,h)*.4,w/2,h*.5,Math.max(w,h)*.72);
			v.addColorStop(0,"#081a2800");
			v.addColorStop(1,"#081a286b");
			rect(g,v,0,0,w,h);
		});
		front=Array.from({length:2},(_,i)=>layer(200,240,1,(g)=>{
			const name=W.props[i?W.props.length-1:0];
			PROPS[name](g,rng(5));
			g.globalCompositeOperation="source-atop";
			rect(g,rgba(mix(W.ground[1],"#0a1d2c",.62),.86),0,0,200,240);
		}));
		motes=Array.from({length:W.motes[1]},()=>({x:r()*w,y:r()*h,z:.4+r()*.9,p:r()*TAU}));
	}

	/** o: { horizon, x (steer -1..1), speed, dt, sides: how far props keep from the middle, front: dark framing plants } */
	function draw(g,o){
		build(o.horizon);
		const t=stage.t,x=stage.calm?0:o.x,dt=stage.calm?0:o.dt,sway=stage.calm?0:sin(t*.07)*.35,
		lite=stage.lite&&!stage.calm;
		const back=(c,slide)=>{
			c.drawImage(sky,-w*.1-slide*w*.012,0,w*1.2,h);
			if(W.aurora)aurora(c,t);
			if(W.night)twinkle(c,t);
			if(W.water)shafts(c,t);
			ridges.forEach((L)=>c.drawImage(L.img,-w*.1-slide*w*.112*L.depth,L.y,w*1.2,L.tall));
			c.drawImage(ground,0,hor,w,h-hor);
			// Haze where the ground meets the sky glues the layers together.
			c.globalAlpha=.75;
			c.drawImage(glow(W.haze),-w*.25,hor-h*.1,w*1.5,h*.2);
			c.globalAlpha=1;
		};
		// A slow device gets the backdrop as one still picture.
		if(lite){
			const k=g.canvas.width/w;
			if(flat?.k!==k){
				flat=layer(w,h,k,(c)=>{back(c,0);c.drawImage(shade,0,0,w,h)});
				flat.k=k;
			}
			g.drawImage(flat,0,0,w,h);
		}else back(g,x+sway);
		const unit=Math.max(h*.62,w*.34),cam=(h-hor)*.92,
		place=(it)=>{const s=1/it.z;return[w/2+(it.x-x*.9)*unit*s*.52,hor+cam*s,s]};
		for(const p of spots){
			p.z-=o.speed*dt;
			if(p.z<.7)p.z+=FAR;
			const[px,py,s]=place(p);
			const size=unit*.5*s*p.s,a=clamp((FAR-p.z)/5,0,1)*.8;
			if(px<-size||px>w+size||a<.03)continue;
			g.globalAlpha=W.patch[0]==="glint"?a*(.55+.45*sin(t*2+p.x*9)):a;
			const road=W.patch[0]==="dash";
			g.drawImage(patches[0],(road?w/2+(Math.round(p.x/3.4)*3.4-x*.9)*unit*s*.52:px)-size,py-size*.25,size*2,size*(road?.24:W.patch[0]==="puff"?.8:.55));
		}
		g.globalAlpha=1;
		const gap=o.sides??0;
		for(const it of items){
			it.z-=o.speed*dt;
			if(it.z<.55){it.z+=FAR;it.kind=Math.floor(rand()*W.props.length);it.x=2+rand()*6}
		}
		items.sort((a,b)=>b.z-a.z);
		for(const it of items){
			const[px,py,s]=place({z:it.z,x:it.side*(it.x+gap)});
			const tall=unit*.62*s*it.s,wide=tall*.833;
			if(px<-wide||px>w+wide)continue;
			const fog=it.z>8?2:it.z>3.6?1:0;
			g.globalAlpha=clamp((FAR-it.z)/3,0,1)*clamp((it.z-.55)*3,0,1);
			const lean=W.water&&!stage.calm?sin(t*.9+it.x)*.05:0,
			float=/isle|balloon|cloud/.test(W.props[it.kind])?tall*(.34+.1*sin(t*.6+it.x)):0;
			if(lean){g.save();g.transform(1,0,lean,1,-lean*py,0)}
			g.drawImage(sprites[it.kind][fog],px-wide/2,py-tall-float,wide,tall);
			if(lean)g.restore();
		}
		g.globalAlpha=1;
	}

	/** Light, dust and framing that sit in front of the craft. */
	function drawFront(g,o){
		const t=stage.t,x=stage.calm?0:o.x;
		const[sx,sy,sr,,halo]=W.sun;
		if(!stage.lite)light(g,halo,sx*w-x*14,sy*hor,sr*5+(stage.calm?0:sin(t*.8)*6),W.night?.22:.3);
		const rush=stage.calm?0:clamp((o.speed-2.4)/9,0,1);
		for(const m of motes){
			if(!stage.calm){
				const dx=(m.x-w/2)/w,dy=(m.y-hor)/h;
				m.x+=(sin(t*.6+m.p)*9+dx*o.speed*90*m.z)*o.dt;
				m.y+=((W.water?-16:W.id==="fjord"?26:-5)*m.z+dy*o.speed*90*m.z)*o.dt;
				if(m.x<-20||m.x>w+20||m.y<-20||m.y>h+20){m.x=w*(.2+stage.rand()*.6);m.y=h*(.15+stage.rand()*.8)}
			}
			const r=2.4+m.z*3.4;
			g.globalAlpha=.35+.35*sin(t*1.4+m.p);
			if(rush>.1){
				const a=Math.atan2(m.y-hor,m.x-w/2);
				pen(g,W.motes[0],1.6);
				g.moveTo(m.x,m.y);
				g.lineTo(m.x+Math.cos(a)*80*rush*m.z,m.y+sin(a)*80*rush*m.z);
				g.stroke();
			}else if(W.water){
				pen(g,W.motes[0],1.3);
				g.arc(m.x,m.y,r*.8,0,TAU);
				g.stroke();
			}else g.drawImage(glow(W.motes[0]),m.x-r,m.y-r,r*2,r*2);
		}
		g.globalAlpha=1;
		if(stage.lite&&!stage.calm)return;
		if(o.front){
			const s=h*.62,sway=stage.calm?0:sin(t*.7)*4;
			g.drawImage(front[0],-s*.5-x*40+sway,h-s*.72,s,s*1.2);
			g.drawImage(front[1],w-s*.42-x*40-sway,h-s*.62,s,s*1.2);
		}
		g.drawImage(shade,0,0,w,h);
	}

	function aurora(g,t){
		g.save();
		g.globalCompositeOperation="lighter";
		const im=glow("#4fe0a8");
		for(let i=0;i<26;i++){
			const k=i/25,y=hor*(.2+.1*sin(k*5+t*.25)+.05*sin(k*13-t*.4));
			g.globalAlpha=.16+.12*sin(k*9+t*.6);
			g.drawImage(im,k*w*1.1-w*.12,y-hor*.2,w*.12,hor*.75);
		}
		g.restore();
	}
	function twinkle(g,t){
		for(let i=0;i<12;i++){
			const x=((i*197.3)%97)/97,y=((i*61.7)%41)/41;
			light(g,"#fff6d6",x*w,y*hor*.62,5+(i%3)*2,.35+.45*sin(t*(.8+(i%4)*.3)+i));
		}
	}
	function shafts(g,t){
		g.save();
		g.globalCompositeOperation="lighter";
		for(let i=0;i<8;i++){
			const x=w*(.02+i*.135)+sin(t*.2+i*2)*26,lean=(x/w-.52)*.7;
			g.save();
			g.globalAlpha=.24+.1*sin(t*.5+i*1.7);
			g.transform(1,0,lean,1,x,0);
			g.drawImage(shaft,0,-4,w*(.07+(i%3)*.045),hor*1.12);
			g.restore();
		}
		g.restore();
	}
	return{draw,drawFront};
}
