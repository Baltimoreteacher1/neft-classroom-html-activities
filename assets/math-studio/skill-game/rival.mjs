/* The rival in Showdown: one face with moods, four kinds of body. It loses power, never health, and ends as a friend.
   Drawn in units where the body is about 200 wide and stands on y = 0. */
const{sin,PI}=Math;
import{TAU,clamp,lerp,light,mix,rgba}from"./stage.mjs";
import{box,dot,fade,pale,path,pen,rect}from"./land.mjs";

const MOODS={
	idle:{lid:.12,brow:.1,mouth:"grin",eye:1},
	sly:{lid:.34,brow:.75,mouth:"smirk",eye:1},
	hurt:{lid:0,brow:-.7,mouth:"oh",eye:1.18},
	happy:{lid:.02,brow:.08,mouth:"big",eye:1.08},
	tired:{lid:.5,brow:-.6,mouth:"flat",eye:.95},
};
const limb=(g,pts,w,c)=>{
	g.lineCap="round";g.lineJoin="round";pen(g,c,w);g.moveTo(...pts[0]);g.bezierCurveTo(...pts[1],...pts[2],...pts[3]);g.stroke();
};

export function createRival(stage,R){
	let blink=0,nextBlink=2,gaze=[0,0];
	const face={...MOODS.idle},dark=mix(R.b,"#0a1a28",.45);

	const BODIES={
		storm(g,t,p){
			const spin=(k)=>sin(t*2.2+k*1.3);
			for(let i=0;i<7;i++){
				const y=-6-i*13,w=18+i*11;
				dot(g,spin(i)*(9-i),y,w,11,fade(g,0,0,[R.b,mix(R.a,R.c,.4),R.b],-w,w));
				pen(g,rgba(R.c,.5),2.4);g.ellipse(spin(i)*(9-i),y,w*.8,7,0,.2,2.2);g.stroke();
			}
			const lumps=[[-88,-128,40],[88,-128,40],[-62,-176,46],[60,-178,48],[0,-204,54],[-40,-110,48],[42,-110,48],[0,-140,72]];
			const shape=(k,dx,dy,fill)=>{
				g.beginPath();
				lumps.forEach(([x,y,r],i)=>{const rr=(r+sin(t*1.6+i)*2.4)*k;g.moveTo(x+dx+rr,y+dy);g.arc(x+dx,y+dy,rr,0,TAU)});
				g.fillStyle=fill;g.fill();
			};
			shape(1,0,0,fade(g,-250,-70,[mix(R.a,R.c,.55),R.a,R.b]));
			shape(.78,-7,-13,fade(g,-258,-150,[rgba(R.c,.85),rgba(R.c,0)]));
			for(const s of[-1,1]){
				const a=sin(t*1.7+s)*8;
				dot(g,s*124,-112+a,25,23,fade(g,-136,-88,[mix(R.a,R.c,.6),R.b]));
				dot(g,s*146,-128+a*1.4,14,14,mix(R.a,R.c,.35));
			}
			const zap=sin(t*5)>.55?p:.25*p;
			for(const s of[-1,1]){
				light(g,R.e,s*70,-86,44,zap*.8);
				path(g,[s*66,-104,s*84,-82,s*73,-80,s*86,-54,s*58,-84,s*69,-86],rgba(R.e,.35+zap*.65));
			}
			return[0,-140,1];
		},
		bot(g,t,p){
			const hop=sin(t*2)*3;
			for(const s of[-1,1]){
				limb(g,[[s*46,-40],[s*60,-24],[s*52,-14],[s*54,-8]],17,R.b);
				box(g,s*56-25,-16,50,17,8,fade(g,-16,0,[R.a,dark]));
				const wave=sin(t*1.8+s*1.2)*13+face.brow*9;
				limb(g,[[s*84,-128+hop],[s*124,-138+hop],[s*140,-84+wave],[s*124,-78+wave]],15,R.b);
				limb(g,[[s*84,-131+hop],[s*122,-141+hop],[s*137,-88+wave],[s*122,-81+wave]],5,rgba(R.c,.6));
				dot(g,s*125,-70+wave,23,23,fade(g,-96,-46,[pale(R.a,.35),R.a,R.b]));
				path(g,[s*125-9,-60+wave,s*125+9,-60+wave,s*125,-40+wave],dark);
			}
			g.save();g.translate(0,hop);
			if(R.hat==="stack")for(const s of[-1,1]){box(g,s*42-13,-262,26,50,4,fade(g,0,0,[R.c,R.a,R.b],s*42-13,s*42+13));box(g,s*42-17,-268,34,11,4,R.b);if(stage.rand()<.05*p)stage.bit({kind:"puff",x:0,y:0,...anchor(s*42,-270),vy:-46,vx:s*9,size:11,life:1.7,color:"#ffffff",alpha:.5})}
			if(R.hat==="plug")for(const s of[-1,1]){box(g,s*26-7,-254,14,42,4,fade(g,0,0,["#ffffff","#8ba6ae"],s*26-7,s*26+7));light(g,R.e,s*26,-254,26,p*(.5+.4*sin(t*6+s)))}
			if(R.hat==="horn"){for(const s of[-1,1]){path(g,[s*18,-204,s*40,-250,s*82,-262,s*58,-236,s*50,-200],fade(g,-262,-200,[R.c,R.b]));g.save();g.scale(s,1);g.translate(70,-176);g.rotate(-.5+sin(t*3)*.1);dot(g,46,0,50,19,fade(g,0,0,[rgba("#eaffc4",.85),rgba("#8fdc8a",.6)],0,90));g.restore()}}
			if(R.hat==="dish"){
				for(const s of[-1,1]){box(g,s*142-34,-216,68,46,5,fade(g,0,0,["#1fa6a2","#17465a"],s*142-34,s*142+34));g.fillStyle="#ffffff59";for(let k=1;k<4;k++)g.fillRect(s*142-34+k*17,-216,2,46);g.fillRect(s*142-34,-194,68,2);limb(g,[[s*80,-170],[s*90,-176],[s*100,-186],[s*108,-192]],7,R.b)}
				limb(g,[[0,-206],[0,-220],[0,-230],[0,-236]],6,R.b);dot(g,0,-242,34,13,fade(g,-256,-228,["#ffffff",R.b]));light(g,R.e,0,-250,24,.4+.5*p*Math.abs(sin(t*2)));
			}
			box(g,-94,-218,188,192,78,fade(g,0,0,[pale(R.a,.35),R.a,mix(R.a,R.b,.55),R.b],-94,94));
			box(g,-94,-218,188,192,78,fade(g,-218,-26,["#ffffff61","#ffffff00","#081a2861"]));
			pen(g,rgba(R.c,.75),4);g.arc(-22,-148,62,PI*1.02,PI*1.5);g.stroke();
			rect(g,rgba(dark,.55),-93,-86,186,5);
			for(let i=0;i<7;i++)dot(g,-72+i*24,-76,3.4,3.4,rgba(R.c,.8));
			box(g,-40,-66,80,25,9,dark);
			for(let i=0;i<6;i++){const on=p*6>i+.2;box(g,-34+i*11.6,-61,9,15,3,on?R.e:rgba(R.c,.16));if(on)light(g,R.e,-29.5+i*11.6,-53,13,.4)}
			g.restore();
			return[0,-140+hop,1];
		},
		golem(g,t,p){
			const f=sin(t*1.4)*5,
			gem=(pts,a,b)=>{const ys=pts.filter((_,i)=>i%2);path(g,pts,fade(g,Math.min(...ys),Math.max(...ys),[a,b]))};
			for(const s of[-1,1]){
				gem([s*24,0,s*18,-44,s*62,-52,s*80,-18,s*74,0],R.a,R.b);
				const y=-84+sin(t*1.6+s)*9;
				gem([s*108,y-34,s*142,y-24,s*154,y+12,s*130,y+36,s*102,y+20,s*96,y-10],"#ffffff",R.b);
				path(g,[s*108,y-34,s*142,y-24,s*122,y+2,s*96,y-10],rgba(R.c,.8));
				gem([s*88,y-74,s*108,y-66,s*100,y-44,s*84,y-52],R.c,R.a);
			}
			g.save();g.translate(0,f);
			gem([-52,-206,-70,-258,-24,-226,0,-276,26,-226,66,-254,54,-204],"#ffffff",R.a);
			gem([-96,-150,-62,-212,0,-228,64,-210,98,-148,84,-66,40,-30,-42,-30,-86,-68],pale(R.a,.4),R.b);
			path(g,[-96,-150,-62,-212,0,-228,-26,-176,-74,-128],rgba("#ffffff",.75));
			path(g,[0,-228,64,-210,98,-148,70,-130,28,-178],rgba(R.c,.35));
			path(g,[98,-148,84,-66,40,-30,56,-84,70,-130],rgba("#17465a",.4));
			path(g,[-86,-68,-42,-30,40,-30,56,-84,-50,-80],rgba("#17465a",.22));
			light(g,R.e,0,-62,60,.75*p);path(g,[0,-84,16,-62,0,-40,-16,-62],pale(R.e,.3*p));
			g.restore();
			return[0,-140+f,1];
		},
		kraken(g,t){
			const arms=(list,c,hi)=>list.forEach(([x,reach,lift,k])=>{
				const w=sin(t*1.5+k)*15,pts=[[x*.42,-66],[x*.9,-20+w*.3],[x+reach*.4,6-lift*.2],[x+reach,-lift+w]];
				limb(g,pts,27,c);limb(g,pts.map(([a,b])=>[a-3,b-6]),7,hi);
				dot(g,pts[3][0],pts[3][1]-3,15,15,c);
				for(let i=1;i<4;i++){const u=i/4.2+.2;const q=(m)=>(1-u)**3*pts[0][m]+3*(1-u)**2*u*pts[1][m]+3*(1-u)*u*u*pts[2][m]+u**3*pts[3][m];dot(g,q(0)+1,q(1)+7,4.4,4.4,R.c)}
			});
			arms([[-104,-26,74,0],[104,26,78,2]],R.b,rgba(R.a,.7));
			arms([[-70,-30,12,4],[70,30,14,5]],mix(R.a,R.b,.55),rgba(R.c,.4));
			const b=sin(t*1.8)*4;
			g.beginPath();g.moveTo(-82,-56);g.bezierCurveTo(-134,-150-b,-92,-262-b,0,-264-b);g.bezierCurveTo(92,-262-b,134,-150-b,82,-56);g.quadraticCurveTo(0,-26,-82,-56);g.closePath();
			g.fillStyle=fade(g,-264,-40,[mix(R.a,R.c,.65),R.a,mix(R.a,R.b,.65),R.b],-50,60);g.fill();
			g.strokeStyle=rgba("#fff6e0",.7);g.lineWidth=6;g.lineCap="round";g.beginPath();g.arc(-8,-168-b,80,PI*1.06,PI*1.38);g.stroke();
			[[52,-226,11],[72,-200,7],[30,-240,6],[-70,-96,8],[76,-92,9]].forEach(([x,y,r])=>dot(g,x,y-b,r,r*.8,rgba(R.c,.6)));
			arms([[-34,-16,-4,7],[34,16,-4,8]],R.a,rgba(R.c,.75));
			return[0,-138-b,1];
		},
	};

	let base=[0,0,1];
	const anchor=(x,y)=>({x:base[0]+x*base[2],y:base[1]+y*base[2]});

	function drawFace(g,[fx,fy],t){
		const eyeR=27*face.eye;
		for(const s of[-1,1]){
			const x=fx+s*34,y=fy-14;
			dot(g,x,y+3,eyeR+4,eyeR+5,rgba(dark,.45));
			dot(g,x,y,eyeR,eyeR*1.08,fade(g,y-eyeR,y+eyeR,["#dbe9e4","#ffffff"]));
			g.save();
			dot(g,x,y,eyeR,eyeR*1.08);
			g.clip();
			const px=x+gaze[0]*10,py=y+gaze[1]*9;
			dot(g,px,py,14,15,"#17465a");dot(g,px,py+3,11,11,"#1fa6a2");dot(g,px,py,8,9,"#0a1f2e");dot(g,px-5,py-6,4.6,4.6,"#ffffff");dot(g,px+5,py+5,2,2,"#ffffff");
			const lid=clamp(face.lid+blink,0,1.05);
			g.translate(x,y-eyeR*1.1);
			g.rotate(s*face.brow*-.32);
			rect(g,R.body==="golem"?R.b:mix(R.a,R.b,.4),-60,-40,120,40+eyeR*2.2*lid);
			g.restore();
			g.save();g.translate(x,y-eyeR-11);g.rotate(s*face.brow*-.42);box(g,-21,-5,42,10,5,dark);g.restore();
		}
		const y=fy+32;
		g.lineCap="round";g.strokeStyle=dark;g.lineWidth=6;
		const mouth=face.mouth;
		if(mouth==="big"||mouth==="grin"){
			const w=mouth==="big"?38:28;const d=mouth==="big"?33:17;
			g.beginPath();g.moveTo(fx-w,y-5);g.quadraticCurveTo(fx,y+1,fx+w,y-5);g.quadraticCurveTo(fx+w*.7,y+d,fx,y+d);g.quadraticCurveTo(fx-w*.7,y+d,fx-w,y-5);g.closePath();
			g.fillStyle=dark;g.fill();g.save();g.clip();
			dot(g,fx,y+d+3,w*.55,d*.5,"#ee7f63");rect(g,"#ffffff",fx-w,y-8,w*2,12);g.restore();
		}else if(mouth==="oh")dot(g,fx,y+8,12,15+sin(t*20)*1.5,dark);
		else{g.beginPath();g.moveTo(fx-22,y+4);if(mouth==="smirk")g.quadraticCurveTo(fx+8,y+15,fx+28,y-7);else g.quadraticCurveTo(fx,y-3,fx+22,y+5);g.stroke()}
		if(face.mouth==="big")for(const s of[-1,1])dot(g,fx+s*66,fy+20,13,8,"#ff9b7880");
	}

	const rival={
		mood:"idle",squash:0,lean:0,hop:0,friend:0,
		/** o: { x, y (feet), size (body height in px), look [x, y], power 0..1, dt } */
		draw(g,o){
			const t=stage.calm?.4:stage.t,want=MOODS[rival.mood],k=stage.calm?1:1-.0004**o.dt;
			for(const key of["lid","brow","eye"])face[key]=lerp(face[key],want[key],k);
			face.mouth=want.mouth;
			gaze=[lerp(gaze[0],o.look[0],k),lerp(gaze[1],o.look[1],k)];
			nextBlink-=o.dt;
			if(nextBlink<0&&!stage.calm)nextBlink=1.8+stage.rand()*3;
			blink=nextBlink<.14&&!stage.calm?1:0;
			const s=o.size/262,lift=rival.hop*o.size*.3;
			dot(g,o.x,o.y+2,112*s*(1-rival.hop*.4),17*s,"#081a284c");
			base=[o.x,o.y-lift,s];
			g.save();
			g.translate(o.x,o.y-lift);
			g.rotate(rival.lean*.16);
			const breathe=stage.calm?0:sin(t*2.1)*.012;
			g.scale(s*(1+rival.squash*.24+breathe),s*(1-rival.squash*.24-breathe));
			const at=BODIES[R.body](g,t,o.power);
			drawFace(g,at,t);
			if(rival.friend>0)hat(g,at,rival.friend);
			g.restore();
		},
	};
	function hat(g,[x,y],k){
		g.save();
		g.translate(x+30,y-78-(1-k)*130);
		g.rotate(.24);
		g.globalAlpha*=k;
		path(g,[-32,0,0,-76,32,0],fade(g,0,0,["#ffe6a6","#f2c15b","#c9852c"],-32,32));
		path(g,[-24,-18,-14,-42,23,-21,29,-7],"#1fa6a2");
		dot(g,0,-78,11,11,"#ee7f63");dot(g,0,0,34,7,"#f7f4ec");
		g.restore();
	}
	return rival;
}
