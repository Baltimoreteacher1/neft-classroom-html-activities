/* Painters for the still parts of a world: sky, land shapes on the horizon, and the props that fly past.
   Each one is painted once into its own canvas, so detail here costs nothing per frame. */
const{sin,cos,PI,max}=Math;
import{TAU,glow,mix,rgba}from"./stage.mjs";

export function path(g,pts,fill){
	g.beginPath();
	for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
	g.closePath();
	if(fill){g.fillStyle=fill;g.fill()}
}
/** Starts an outline: colour, then width. */
export const pen=(g,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath()};
export const line=(g,c,w,...pts)=>{
	pen(g,c,w);
	for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
	g.stroke();
};
export function dot(g,x,y,rx,ry=rx,fill=null){
	g.beginPath();
	g.ellipse(x,y,max(0,rx),max(0,ry),0,0,TAU);
	if(fill){g.fillStyle=fill;g.fill()}
}
export const rect=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
/** A colour mixed toward white. */
export const pale=(c,k)=>mix(c,"#ffffff",k);
export function fade(g,y0,y1,stops,x0=0,x1=x0){
	const f=g.createLinearGradient(x0,y0,x1,y1);
	stops.forEach((s,i)=>f.addColorStop(i/(stops.length-1),s));
	return f;
}
export function box(g,x,y,w,h,r,fill){
	g.beginPath();
	g.roundRect(x,y,w,h,r);
	if(fill){g.fillStyle=fill;g.fill()}
}

export function cloud(g,x,y,r,top,low,rand){
	const n=7;
	const lumps=Array.from({length:n},(_,i)=>{
		const k=i/(n-1)-.5;
		return[x+k*r*3.1,y-cos(k*2.6)*r*.55+rand()*r*.2,r*(.42+cos(k*2.9)*.42+rand()*.16)];
	});
	const shape=(dx,dy,k,fill)=>{
		g.beginPath();
		for(const[cx,cy,cr]of lumps){g.moveTo(cx+dx+cr*k,cy+dy);g.ellipse(cx+dx,cy+dy,cr*k,cr*k*.94,0,0,TAU)}
		g.fillStyle=fill;
		g.fill();
	};
	shape(0,0,1,fade(g,y-r*1.2,y+r*.75,[top,mix(top,low,.35),low]));
	shape(-r*.07,-r*.1,.8,fade(g,y-r*1.3,y+r*.1,[rgba("#ffffff",.75),rgba("#ffffff",0)]));
}

export function paintSky(g,w,h,hor,W,rand){
	rect(g,fade(g,0,hor,W.sky),0,0,w,h);
	if(W.night){
		for(let i=0;i<130;i++){
			g.globalAlpha=.25+rand()*.7;
			dot(g,rand()*w,rand()**1.5*hor*.9,rand()**3*1.5+.5,undefined,"#fffbe9");
		}
		g.globalAlpha=1;
	}
	const[sx,sy,sr,core,halo]=W.sun;
	const x=sx*w,y=sy*hor;
	g.save();
	g.globalCompositeOperation=W.night?"lighter":"source-over";
	g.globalAlpha=W.night?.45:.85;
	const R=sr*(W.night?6:8);
	g.drawImage(glow(halo),x-R,y-R,R*2,R*2);
	g.restore();
	if(!W.water){
		dot(g,x,y,sr,sr,core);
		if(W.night){g.globalAlpha=.16;dot(g,x+sr*.3,y-sr*.2,sr*.22,undefined,W.sky[1]);dot(g,x-sr*.3,y+sr*.3,sr*.3,undefined,W.sky[1]);g.globalAlpha=1}
	}
	if(W.planet){
		const px=w*.74,py=hor*.42,pr=Math.min(w,h)*.17;
		g.save();
		g.translate(px,py);
		g.rotate(-.35);
		const ring=(from,to)=>{
			for(const[k,c,lw]of[[1.95,"#f7e3b0",5],[1.72,"#d99a5b",11],[1.48,"#f2c15b",6]]){
				pen(g,rgba(c,.8),(lw*pr)/90);
				g.ellipse(0,0,pr*k,pr*k*.27,0,from,to);
				g.stroke();
			}
		};
		ring(PI,TAU);
		dot(g,0,0,pr,pr,fade(g,-pr,pr,["#ffdf9c","#ef9a5f","#7c4a2e"],-pr*.7,pr*.8));
		g.save();
		dot(g,0,0,pr);
		g.clip();
		[-.55,-.2,.12,.5].forEach((k,i)=>dot(g,0,k*pr,pr*1.2,pr*(.06+.04*(i%3)),"#fff0c847"));
		g.restore();
		ring(0,PI);
		g.restore();
	}
	if(W.clouds){
		const[top,low]=W.clouds;
		for(let i=0;i<9;i++){
			const k=i/9;
			g.globalAlpha=(W.night?.3:.55)+k*.25;
			cloud(g,rand()*w,hor*(.12+k*.72),(40-k*24)*(w>700?1:.7),top,low,rand);
		}
		g.globalAlpha=1;
	}
}

/** Uneven skyline made of summed waves. */
const waves=(rand,n=4)=>{
	const parts=Array.from({length:n},(_,i)=>[rand()*TAU,(i+1)*(1.2+rand()),1/(i+1)]);
	return(x)=>parts.reduce((s,[p,f,a])=>s+sin(x*f+p)*a,0)/2;
};

const RIDGES={
	peaks(g,w,base,amp,c,hz,rand){
		const n=Math.ceil(w/(amp*1.1));
		for(let i=-1;i<=n;i++){
			const x=(i+rand()*.6)*(w/n),p=amp*(.5+rand()*.5),half=p*(.8+rand()*.4),mid=x+half*(rand()*.3-.15);
			path(g,[x-half,base,x-half*.45,base-p*.52,mid,base-p,x+half*.42,base-p*.6,x+half,base],fade(g,base-p,base,[c,mix(c,hz,.75)]));
			path(g,[mid,base-p,x-half*.45,base-p*.52,x-half*.75,base-p*.2,x-half*.15,base-p*.4,mid-half*.08,base-p*.66],rgba(mix(c,"#fffbe8",.62),.7));
		}
	},
	hills(g,w,base,amp,c,hz,rand){
		const f=waves(rand),pts=[0,base];
		for(let x=0;x<=w+8;x+=8)pts.push(x,base-amp*(.55+f(x/170)*.4));
		pts.push(w+8,base);
		path(g,pts,fade(g,base-amp,base,[mix(c,"#fff7d8",.22),c,mix(c,hz,.5)]));
	},
	trees(g,w,base,amp,c,hz,rand){
		const f=waves(rand);
		for(let row=0;row<2;row++){
			const tone=row?c:mix(c,hz,.35);
			for(let x=-20;x<w+20;x+=amp*(.13+rand()*.12)){
				const top=base-amp*(.5-row*.2+f(x/150+row)*.3),r=amp*(.1+rand()*.12);
				dot(g,x,top,r,r*1.1,fade(g,top-r,top+r,[mix(tone,"#fff4b8",.3),tone]));
				rect(g,fade(g,top,base,[tone,mix(tone,hz,.45)]),x-r,top,r*2,base-top);
			}
		}
	},
	mesa(g,w,base,amp,c,hz,rand){
		let x=-40;
		while(x<w+40){
			const bw=amp*(.5+rand()*1.5),bh=amp*(.35+rand()*.65),s=bw*.1,top=base-bh;
			path(g,[x-s*2.4,base,x-s,base-bh*.42,x,top+bh*.1,x+s*.6,top,x+bw-s,top,x+bw,top+bh*.16,x+bw+s,base-bh*.36,x+bw+s*3,base],fade(g,top,base,[c,mix(c,hz,.7)]));
			path(g,[x+s*.6,top,x+bw*.3,top,x+bw*.24,base-bh*.4,x-s*.6,base-bh*.4],rgba(mix(c,"#fff0c2",.6),.55));
			for(let k=.18;k<.6;k+=.13){rect(g,rgba(mix(c,"#5a2a1c",.4),.22),x,top+bh*k,bw,bh*.035)}
			x+=bw*(.8+rand()*.9);
		}
	},
	city(g,w,base,amp,c,hz,rand){
		let x=-20;
		while(x<w+20){
			const bw=amp*(.13+rand()*.2),bh=amp*(.3+rand()**1.6*.7),top=base-bh;
			rect(g,fade(g,top,base,[c,mix(c,hz,.55)]),x,top,bw,bh);
			if(rand()<.3)path(g,[x,top,x+bw/2,top-bw*.7,x+bw,top],c);
			else if(rand()<.4){g.fillRect(x+bw*.45,top-bh*.2,2,bh*.2)}
			rect(g,rgba("#ffffff",.12),x,top,max(1.5,bw*.1),bh);
			for(let yy=top+6;yy<base-4;yy+=7){
				for(let xx=x+5;xx<x+bw-4;xx+=6){
					if(rand()<.42){rect(g,rgba(rand()<.8?"#ffd987":"#8ff0df",.35+rand()*.6),xx,yy,2.6,3.6)}
				}
			}
			x+=bw+(rand()<.4?0:rand()*9);
		}
	},
	ice(g,w,base,amp,c,hz,rand){
		for(let x=0;x<w;x+=amp*(1.2+rand()*2.6)){
			const p=amp*(.4+rand()*.8);
			path(g,[x-p,base,x-p*.6,base-p*.6,x+p*.1,base-p,x+p*.8,base-p*.4,x+p,base],fade(g,base-p,base,["#ffffff",c,mix(c,"#3f94a5",.6)]));
			path(g,[x+p*.1,base-p,x+p*.8,base-p*.4,x+p,base,x+p*.2,base],rgba("#2f7d92",.35));
		}
	},
	reef(g,w,base,amp,c,hz,rand){
		const f=waves(rand),pts=[0,base];
		for(let x=0;x<=w+6;x+=6)pts.push(x,base-amp*(.35+f(x/120)*.28+Math.abs(sin(x/41))*.1));
		pts.push(w+6,base);
		for(let i=0;i<w/90;i++){
			const x=rand()*w,p=amp*(.5+rand()*.5),r=p*(.12+rand()*.14);
			box(g,x-r,base-p,r*2,p,[r,r,0,0],fade(g,base-p,base,[mix(c,"#9fe8d8",.28),c,mix(c,hz,.5)]));
		}
		path(g,pts,fade(g,base-amp*.8,base,[mix(c,"#9fe8d8",.2),c,mix(c,hz,.55)]));
	},
	cloud(g,w,base,amp,c,hz,rand){
		for(let x=-30;x<w+40;x+=amp*1.4)cloud(g,x,base-amp*(.1+rand()*.3),amp*(.5+rand()*.4),pale(c,.6),c,rand);
	},
	craters(g,w,base,amp,c,hz,rand){
		RIDGES.hills(g,w,base,amp,c,hz,rand);
		for(let i=0;i<w/130;i++){
			const x=rand()*w,r=amp*(.12+rand()*.14);
			dot(g,x,base-amp*.5,r*1.5,r,rgba("#bff5e6",.5));
			dot(g,x,base-amp*.47,r*1.5,r,c);
		}
	},
	palms(g,w,base,amp,c,hz,rand){
		for(let i=0;i<5;i++){
			const x=w*(.04+i*.23+rand()*.05);
			dot(g,x,base,amp*(1.2+rand()),amp*.4,fade(g,base-amp*.4,base,[mix(c,"#ffd98a",.4),c]));
			for(let k=0;k<4;k++)palm(g,x+(k-1.5)*amp*.45,base-amp*.2,amp*(.6+rand()*.5),c,mix(c,"#ffd98a",.35),rand()-.5);
		}
	},
};
export const ridge=(g,type,...rest)=>RIDGES[type](g,...rest);

export function palm(g,x,y,s,dark,lit,lean=.2){
	g.lineCap="round";
	g.strokeStyle=dark;
	g.lineWidth=s*.07;
	const tx=x+lean*s*.5,ty=y-s;
	g.beginPath();
	g.moveTo(x,y);
	g.quadraticCurveTo(x,y-s*.6,tx,ty);
	g.stroke();
	for(let i=0;i<8;i++){
		const a=PI*(1.05+(i/7)*.9),ex=tx+cos(a)*s*.55,ey=ty+sin(a)*s*.3+s*.2;
		g.beginPath();
		g.moveTo(tx,ty);
		g.quadraticCurveTo(tx+cos(a)*s*.35,ty+sin(a)*s*.42,ex,ey);
		g.quadraticCurveTo(tx+cos(a)*s*.28,ty+sin(a)*s*.18,tx,ty);
		g.fillStyle=i%2?dark:lit;
		g.fill();
	}
}
