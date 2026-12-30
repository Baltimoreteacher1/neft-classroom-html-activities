/* The things students build: eight pieces each, then a moment when it all comes alive.
   Local units: x from -170 to 170, the ground is y = 0 and up is negative. */
const{sin,cos,PI,floor}=Math;
import{TAU,clamp,ease,layer,light,mix,rgba}from"./stage.mjs";
import{box,dot,fade,line as stroke,pale,path,pen,rect}from"./land.mjs";

const N="#17324d",T="#1fa6a2",A="#f2c15b",C="#ee7f63",W="#f7f4ec",S="#8ba6ae",D="#0e5f63",G="#4f9c63";
let ctx;
const lit=(c,x0,x1)=>fade(ctx,0,0,[pale(c,.35),c,mix(c,"#0a1d2c",.45)],x0,x1);
/** Shaded block: centre x, bottom y, width, height. */
const bx=(x,y,w,h,c,r=3)=>box(ctx,x-w/2,y-h,w,h,r,lit(c,x-w/2,x+w/2));
/** Shaded block that narrows from w0 to w1. */
const taper=(x,y,w0,w1,h,c)=>path(ctx,[x-w0/2,y,x-w1/2,y-h,x+w1/2,y-h,x+w0/2,y],lit(c,x-w0/2,x+w0/2)),
dome=(x,y,r,c,h=r)=>{ctx.beginPath();ctx.ellipse(x,y,r,h,0,PI,TAU);ctx.closePath();ctx.fillStyle=lit(c,x-r,x+r);ctx.fill()},
line=(...a)=>{ctx.lineCap="round";stroke(ctx,...a)},
win=(x,y,w=9,h=12)=>{box(ctx,x-w/2-2,y-2,w+4,h+4,4,N);box(ctx,x-w/2,y,w,h,3,"#ffe6a0")};
const tower=(x,w,h,c,roof)=>()=>{
	bx(x,0,w,h,c,[5,5,0,0]);
	if(roof===1)path(ctx,[x-w/2,-h,x,-h-w*.8,x+w/2,-h],lit(mix(c,W,.3),x-w/2,x+w/2));
	if(roof===2){line(S,3,x,-h,x,-h-26);dot(ctx,x,-h-27,4,4,C)}
	if(roof===3)dome(x,-h,w/2,A);
	for(let i=0;i<floor((h-14)/14);i++)for(let k=0;k<floor(w/11);k++)if((i*7+k*5+x)%4){rect(ctx,(i+k)%5?"#ffe6a0":"#8ff5e2",x-w/2+6+k*11,-h+10+i*14,6,7)}
};
const rocks=(w,c)=>{path(ctx,[-w,0,-w*.86,-16,-w*.5,-22,-w*.1,-30,w*.4,-24,w*.8,-14,w,0],fade(ctx,-30,0,[mix(c,"#fff3d0",.4),c]))},
cable=(x0,x1,y,sag)=>{pen(ctx,W,4);ctx.moveTo(x0,y);ctx.quadraticCurveTo((x0+x1)/2,y+sag*2,x1,y);ctx.stroke();for(let i=1;i<12;i++){const u=i/12;const yy=y+4*sag*u*(1-u);line(rgba(W,.8),1.6,x0+(x1-x0)*u,yy,x0+(x1-x0)*u,-62)}},
deck=(x,w)=>{bx(x,-46,w,9,N,0);bx(x,-54,w,9,C,0);for(let i=-w/2+9;i<w/2;i+=18)line(S,2.4,x+i-9,-37,x+i,-46,x+i+9,-37)},
pylon=(x)=>()=>{for(const s of[-11,11])bx(x+s,0,10,176,T);for(const y of[-168,-122,-76,-18])bx(x,y,32,8,D);dot(ctx,x,-180,6,6,A)},
sails=(a)=>{ctx.save();ctx.translate(0,-138);ctx.rotate(a);for(let i=0;i<2;i++){line("#7e4f2c",5,0,0,0,-92);box(ctx,2,-92,23,70,2,rgba(W,.95));for(let k=0;k<5;k++)line(S,1.5,2,-90+k*16,25,-90+k*16);path(ctx,[2,-92,25,-92,25,-80,2,-80],C);ctx.rotate(PI)}dot(ctx,0,0,8,8,A);ctx.restore()},
pod=(x,r,c)=>{bx(x,0,r*.5,22,S);dome(x,-16,r,c,r*1.05);bx(x,-10,r*2+8,9,N,4);pen(ctx,"#ffffff99",3);ctx.arc(x,-16,r*.82,PI*1.1,PI*1.4);ctx.stroke()},
port=(x,y,r)=>{dot(ctx,x,y,r+3,r+3,N);dot(ctx,x,y,r,r,"#ffe6a0")},
WY=-112,
cabins=(from,turn=0)=>{for(let i=from;i<12;i+=4){const a=(i/12)*TAU+turn;const x=cos(a)*88;const y=WY+sin(a)*88;line(N,2,x,y,x,y+8);box(ctx,x-11,y+6,22,17,[5,5,9,9],[C,T,A][floor(i/4)%3]);box(ctx,x-8,y+9,16,6,2,"#fff3c9")}},
rim=(turn=0)=>{for(const[r,w]of[[88,6],[74,3]]){pen(ctx,W,w);ctx.arc(0,WY,r,0,TAU);ctx.stroke()}for(let i=0;i<12;i++){const a=(i/12)*TAU+turn;line(rgba(W,.85),2.4,0,WY,cos(a)*88,WY+sin(a)*88)}},
bulbs=(turn=0,t=0)=>{for(let i=0;i<24;i++){const a=(i/24)*TAU+turn;const x=cos(a)*81;const y=WY+sin(a)*81;dot(ctx,x,y,3.4,3.4,i%2?A:"#8ff5e2");if(t)light(ctx,i%2?A:"#8ff5e2",x,y,15,.45+.4*sin(t*5+i*1.6))}};
const ship=[
	()=>{taper(-13,-22,24,14,16,S);taper(13,-22,24,14,16,S)},
	()=>bx(0,-36,48,50,W),()=>{bx(0,-86,48,38,C,0);bx(0,-92,48,5,A,0)},
	()=>{bx(0,-124,48,34,W,0);port(0,-141,9)},
	()=>{ctx.beginPath();ctx.moveTo(-24,-158);ctx.quadraticCurveTo(-18,-198,0,-214);ctx.quadraticCurveTo(18,-198,24,-158);ctx.closePath();ctx.fillStyle=lit(C,-24,24);ctx.fill()},
	()=>{for(const s of[-1,1])path(ctx,[s*24,-80,s*52,-34,s*52,-20,s*24,-38],lit(T,-52,52))},
];

const SETS={
	observatory:{
		p:[()=>rocks(166,G),()=>bx(0,-24,128,46,W),()=>{bx(0,-70,116,30,S);for(let i=-2;i<3;i++)win(i*22,-94)},
			()=>{bx(-106,-18,66,44,"#c98d54");path(ctx,[-144,-62,-106,-88,-68,-62],lit(C,-144,-68));win(-118,-50);win(-94,-50)},
			()=>{box(ctx,-13,-54,26,32,[13,13,0,0],N);box(ctx,-9,-50,18,28,[9,9,0,0],A)},
			()=>{dome(0,-98,62,T);path(ctx,[-4,-98,12,-159,34,-150,22,-98],N)},
			()=>{ctx.save();ctx.translate(14,-120);ctx.rotate(.55);bx(0,0,18,62,W);bx(0,-60,25,15,A);ctx.restore()},
			()=>{line(S,4,104,-18,104,-84);ctx.save();ctx.translate(104,-88);ctx.rotate(-.7);dome(0,0,25,W,15);ctx.restore()}],
		live(g,t,k){light(g,"#fff3c9",62,-196,60+12*sin(t*3),k);for(let i=0;i<3;i++){const u=(t*.45+i/3)%1;const x=200-u*330;const y=-270+u*90+i*22;line(rgba("#fff6d6",(1-u)*k),3,x,y,x+46,y-13);light(g,"#fff6d6",x,y,16,(1-u)*k)}},
	},
	bridge:{
		p:[pylon(-86),pylon(86),()=>deck(-128,84),()=>deck(0,172),()=>deck(128,84),()=>cable(-86,86,-168,48),
			()=>{for(const s of[-1,1]){line(W,4,s*86,-168,s*170,-58);for(let i=1;i<6;i++)line(rgba(W,.8),1.6,s*(86+i*14),-168+i*18.3,s*(86+i*14),-58)}},
			()=>{for(const x of[-140,-50,0,50,140]){line(N,3,x,-60,x,-82);dot(ctx,x,-85,5,5,"#ffe6a0")}}],
		live(g,t,k){for(const x of[-140,-50,0,50,140])light(g,"#ffd985",x,-85,26,k*.8);const x=((t*62)%460)-230;for(let i=0;i<3;i++){const c=x-i*41;if(Math.abs(c)<160){box(g,c-18,-87,36,24,5,i?T:A);box(g,c-13,-83,26,9,2,"#fffbe9")}}},
	},
	skyline:{
		p:[tower(-136,44,84,T),tower(-88,40,134,"#2b6f79",1),tower(-40,46,108,C),tower(12,50,186,"#25707f",2),tower(64,40,128,A),tower(110,44,156,"#2b6f79",3),tower(150,32,92,C),
			()=>{for(const x of[-160,-112,-64,-14,40,88,132]){bx(x,0,5,14,"#6e4a30");dot(ctx,x,-20,13,13,G)}}],
		live(g,t,k){for(const s of[-1,1]){ctx.save();g.translate(s*100,0);g.rotate(s*-.2+sin(t*.8+s)*.4);g.globalCompositeOperation="lighter";path(g,[-5,0,-40,-330,40,-330,5,0],fade(g,0,-330,[rgba("#ffe6a0",.5*k),rgba("#ffe6a0",0)]));g.restore()}for(let i=0;i<9;i++)light(g,i%2?"#8ff5e2":A,-140+i*35,-50-((i*47)%90),22,k*(.3+.4*sin(t*3+i*2)))},
	},
	lighthouse:{
		p:[()=>rocks(150,"#5c7f88"),()=>{bx(-78,-16,74,38,W);path(ctx,[-122,-54,-78,-82,-34,-54],lit(C,-122,-34));win(-92,-44);win(-64,-44)},()=>taper(20,-22,66,58,44,W),()=>taper(20,-66,58,51,40,C),
			()=>{taper(20,-106,51,44,40,W);win(20,-136)},()=>{bx(20,-146,66,7,N);for(let i=-3;i<4;i++)line(N,2.4,20+i*10,-152,20+i*10,-164);line(N,3,-12,-164,52,-164)},
			()=>{bx(20,-153,34,30,"#ffe6a0");for(const x of[4,20,36])line(N,3,x,-153,x,-183)},()=>{dome(20,-183,25,C,21);line(N,3,20,-204,20,-216)}],
		live(g,t,k){for(const s of[0,PI]){const c=cos(t*.9+s);g.save();g.globalCompositeOperation="lighter";path(g,[20,-168,20+c*520,-230,20+c*520,-100],fade(g,0,0,[rgba("#fff3c9",.75*k),rgba("#fff3c9",0)],20,20+c*520+.1));g.restore()}light(g,"#fff3c9",20,-168,66,k);light(g,"#ffd985",-78,-38,46,k*.7)},
	},
	windmill:{
		p:[()=>rocks(166,G),()=>taper(0,-24,84,76,26,S),()=>taper(0,-50,72,46,82,W),()=>{box(ctx,-11,-56,22,30,[11,11,0,0],"#7e4f2c");win(0,-84);win(0,-112)},()=>dome(0,-130,29,C,27),()=>sails(.5),()=>sails(.5+PI/2),
			()=>{for(let x=-152;x<-52;x+=18){line(W,4,x,-10,x,-34);line(W,3,x,-26,x+18,-26)}for(let i=0;i<9;i++){line(G,2.4,66+i*10,-14,66+i*10,-30);dot(ctx,66+i*10,-33-(i%2)*4,5,5,[A,C,W][i%3])}}],
		skip:[5,6],
		live(g,t,k){const a=.5+t*1.1;sails(a);sails(a+PI/2);light(g,"#ffe6a0",0,-78,40,k*.6);for(let i=0;i<5;i++){const u=t*.9+i*1.3;const x=sin(u)*130;const y=-90-cos(u*1.4+i)*60;const f=5+4*sin(t*16+i);dot(g,x-f,y,6,4,i%2?A:C);dot(g,x+f,y,6,4,i%2?A:C)}},
	},
	sealab:{
		p:[()=>{bx(0,0,150,14,S,7);for(const x of[-56,0,56])taper(x,-8,14,9,26,N)},()=>{ctx.save();ctx.translate(0,-18);pod(0,58,T);ctx.restore();port(-27,-58,10);port(0,-62,12);port(27,-58,10)},()=>bx(-76,-20,48,17,A,8),()=>{pod(-116,36,C);port(-116,-34,10)},
			()=>bx(76,-20,48,17,A,8),()=>{pod(116,36,C);port(116,-34,10)},()=>{bx(0,-92,25,44,W);dome(0,-136,19,A);port(0,-118,6);line(S,4,0,-154,0,-176,17,-176)},
			()=>{for(const[x,h]of[[-158,60],[-146,38],[152,52],[163,34]]){pen(ctx,"#4cbf8b",7);ctx.moveTo(x,0);ctx.quadraticCurveTo(x-13,-h/2,x+5,-h);ctx.stroke()}for(const x of[-66,66]){line(N,4,x,0,x,-9);dot(ctx,x,-11,6,6,"#ffe6a0")}}],
		live(g,t,k){for(const[x,y]of[[-27,-58],[0,-62],[27,-58],[-116,-34],[116,-34],[0,-118],[-66,-11],[66,-11]])light(g,"#ffe6a0",x,y,34,k*(.6+.2*sin(t*2+x)));for(let i=0;i<9;i++){const a=t*.7+i*.7;const x=cos(a)*(150+(i%3)*16);const y=-112+sin(a)*58-(i%3)*14;const d=sin(a)>0?1:-1;dot(g,x,y,10,5.5,i%2?A:W);path(g,[x+d*8,y,x+d*17,y-6,x+d*17,y+6],i%2?C:A)}for(let i=0;i<8;i++){const u=(t*.35+i/8)%1;pen(g,rgba("#d9fff4",(1-u)*k),2);g.arc(17+sin(u*9+i)*9,-180-u*130,4+(i%3)*2,0,TAU);g.stroke()}},
	},
	rocket:{
		p:[()=>{bx(0,0,190,13,S,4);bx(0,-10,84,12,N)},()=>{for(const x of[-84,-62])bx(x,-12,6,170,C);for(let y=-24;y>-176;y-=24)line(C,3,-84,y,-62,y-22);bx(-46,-120,40,7,A)},...ship],
		skip:[2,3,4,5,6,7],
		live(g,t,k){const up=26+ease.inOut(k)*44+sin(t*1.6)*9;for(let i=0;i<7;i++){const u=(t*.8+i/7)%1;dot(g,(i%2?1:-1)*(14+u*130),-10-u*12,13+u*20,10+u*13,rgba(W,.75*(1-u)))}g.save();g.translate(sin(t*40)*.8,-up);for(const x of[-13,13]){path(g,[x-9,-22,x+9,-22,x,24+sin(t*34+x)*9],A);path(g,[x-5,-22,x+5,-22,x,6],"#fffbe9");light(g,"#ffb14e",x,-10,58,.8)}ship.forEach((f)=>f());g.restore()},
	},
	wheel:{
		p:[()=>{bx(0,0,210,12,"#c98d54",3);for(let i=-4;i<5;i++)line("#7e4f2c",2,i*22,-11,i*22,0)},()=>{for(const s of[-1,1]){line(D,11,s*56,-10,0,WY);line(T,6,s*56,-10,0,WY)}},()=>rim(),()=>cabins(0),()=>cabins(1),()=>cabins(2),()=>cabins(3),
			()=>{bulbs();dot(ctx,0,WY,13,13,C);dot(ctx,0,WY,7,7,A);bx(94,-11,34,30,W);path(ctx,[72,-40,94,-58,116,-40],C)}],
		skip:[2,3,4,5,6,7],
		live(g,t){const a=t*.35;rim(a);for(let i=0;i<4;i++)cabins(i,a);bulbs(a,t);dot(g,0,WY,13,13,C);dot(g,0,WY,7,7,A);bx(94,-11,34,30,W);path(g,[72,-40,94,-58,116,-40],C)},
	},
};

export function createBuild(stage,world){
	const set=SETS[world.build],
	paint=(fn)=>layer(400,260,Math.max(1.5,stage.scale),(g)=>{ctx=g;g.translate(200,246);fn()}),
	pieces=set.p.map(paint);
	const plan=pieces.map((img)=>layer(400,260,1,(g)=>{
		g.globalAlpha=.95;
		for(const[x,y]of[[-1.6,0],[1.6,0],[0,-1.6],[0,1.6]])g.drawImage(img,x,y,400,260);
		g.globalCompositeOperation="source-in";
		g.globalAlpha=1;rect(g,world.night||world.water?"#e6fff7":"#12465a",0,0,400,260);
		g.globalCompositeOperation="destination-out";
		g.globalAlpha=.74;g.drawImage(img,0,0,400,260);
	}));
	const drop=pieces.map(()=>1);
	return{
		/** Pieces from..to swing in from above; onLand fires when the last one touches down. */
		place(from,to,onLand){
			for(let i=from;i<to;i++){
				drop[i]=0;
				stage.tween(620,(k)=>{drop[i]=k;if(k===1&&i===to-1)onLand()},(k)=>k,(i-from)*90);
			}
		},
		/** o: { x, y (ground), s (scale), count (placed pieces), live 0..1, lights } */
		draw(g,o){
			ctx=g;
			g.save();
			g.translate(o.x,o.y);
			g.scale(o.s,o.s);
			const glowUp=clamp(o.live||0,0,1);
			pieces.forEach((img,i)=>{
				if(glowUp&&set.skip?.includes(i))return;
				if(i>=o.count){
					if(stage.calm)g.globalAlpha=.5;
					else g.globalAlpha=(i===o.count?.62:.36)+.12*sin(stage.t*2.4+i);
					g.drawImage(plan[i],-200,-246);
					g.globalAlpha=1;
					return;
				}
				const k=drop[i];
				if(k>=1){g.drawImage(img,-200,-246,400,260);return}
				if(stage.calm){g.globalAlpha=k;g.drawImage(img,-200,-246,400,260);g.globalAlpha=1;return}
				const fall=clamp(k/.62,0,1),sq=k>.62?sin(((k-.62)/.38)*PI)*.1*(1-k)*4:0;
				g.save();
				g.translate(0,-(1-ease.in(fall))*250);
				g.rotate((1-fall)*.12);
				g.scale(1+sq,1-sq);
				g.drawImage(img,-200,-246,400,260);
				g.restore();
			});
			if(o.lights){
				for(let i=0;i<=14&&o.lights;i++){
					const u=i/14;const x=-170+u*340;const y=-26+4*14*u*(1-u);
					const c=[A,"#8ff5e2",C][i%3];
					dot(g,x,y,4,5,c);light(g,c,x,y,13,.5);
				}
			}
			if(glowUp)set.live(g,stage.calm?.8:stage.t,glowUp);
			g.restore();
		},
	};
}
