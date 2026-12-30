/* What the canvas shows in each mode. A scene acts out results already decided. */
const{sin,cos,PI,min,max}=Math;
import{TAU,clamp,ease,lerp,light,mix,rgba}from"./stage.mjs";
import{createScenery}from"./scenery.mjs";
import{drawCraft}from"./craft.mjs";
import{createRival}from"./rival.mjs";
import{createBuild}from"./builds.mjs";
import{dot,pale}from"./land.mjs";

/** env: { stage, W, sound, rects() -> { focus, answers: [{x, y, w, h}] }, state() -> play state } */
export function createScene(mode,env){
	const{stage,W,sound,rects}=env;
	const land=createScenery(stage,W),rival=mode==="duel"?createRival(stage,W.rival):null;
	let build=mode==="build"?createBuild(stage,W):null;
	const craft={x:null,y:0,vx:0,size:1,boost:0,wobble:0,squash:0};
	let speed=2.2,goal=2.2,gates=0,passing=null,aimed=-1,steer=null,ending=false,live=0,
	spin=0,orbs=[],party=0,horizon=0,sized="",feel=0,site=null;
	const colors=W.spark,calmMs=(ms)=>(stage.calm?260:ms),mid=(r)=>[r.x+r.w/2,r.y+r.h/2];

	function layout(){
		const r=rects(),
		key=`${stage.w}x${stage.h}`;
		if(sized!==key){
			sized=key;
			const{focus}=r;
			const y=mode==="flight"&&r.answers[0]?r.answers[0].y+r.answers[0].h*(stage.w<640?.5:.62):focus.y+focus.h*(mode==="duel"?.66:mode==="build"?.76:.3);
			horizon=clamp(y/stage.h,.18,.72);
		}
		return r;
	}
	const ringOf=(r)=>{
		const size=clamp(min(r.w*.42,(r.h-56)*.52),26,74);
		return[r.x+r.w/2,r.y+size+8,size];
	};

	function drawGate(g,i,r,far){
		const{tried=[],removed=-1}=env.state();
		const shut=tried.includes(i)||i===removed;
		const[cx,cy,size]=ringOf(r);
		let s=size,a=clamp(far*1.6,0,1),x=cx,y=cy+(stage.calm?0:sin(stage.t*1.5+i*1.4)*3);
		if(!stage.calm){
			const k=.08+.92*ease.out(far);
			x=lerp(stage.w/2,cx,k);
			y=lerp(horizon*stage.h,y,k);
			s*=k;
		}
		if(passing){
			if(passing.i===i&&passing.good){s*=1+passing.k*3.2;a*=1-passing.k}else a*=1-passing.k;
		}
		const hot=aimed===i&&!shut;
		if(hot)s*=1.06;
		if(a<.02)return;
		const[main,dark]=shut?["#8ba6ae","#4d6672"]:W.ring;
		g.save();
		g.globalAlpha=a*(shut?.6:1);
		if(!shut){
			dot(g,x,y,s*.92,s*.92,rgba(pale(main,.7),hot?.34:.16));
			light(g,main,x,y,s*(hot?2:1.55),hot?.75:.35);
			g.lineWidth=s*.03;
			g.strokeStyle="#ffffff8c";
			for(let k=0;k<3;k++){const u=stage.calm?k/3:(stage.t*.35+k/3)%1;g.globalAlpha=a*(1-u)*.8;g.beginPath();g.arc(x,y,s*u*.9,0,TAU);g.stroke()}
			g.globalAlpha=a;
		}
		const arc=(w,c,r0,from=0,to=TAU)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.arc(x,y,r0,from,to);g.stroke()};
		arc(s*.27,dark,s);
		arc(s*.19,main,s);
		arc(s*.055,"#ffffffbf",s*1.045,PI*1.05,PI*1.72);
		for(let k=0;k<8;k++){
			const u=(k/8)*TAU+.39,on=!shut&&sin((stage.calm?0:stage.t*4)-k*.785)>.2;
			dot(g,x+cos(u)*s,y+sin(u)*s,s*.055,s*.055,on?"#ffffff":dark);
		}
		g.restore();
	}

	function moveCraft(dt,tx,ty,size){
		if(craft.x===null){craft.x=tx;craft.y=ty+60}
		const k=stage.calm?1:1-.002**dt,old=craft.x;
		craft.x=lerp(craft.x,tx,k);
		craft.y=lerp(craft.y,ty,k);
		craft.vx=lerp(craft.vx,(craft.x-old)/max(dt,.008),.2);
		craft.size=lerp(craft.size,size,k);
		craft.wobble*=.06**dt;
		craft.squash*=.02**dt;
	}
	function paintCraft(g){
		const t=stage.t;
		drawCraft(g,W.craft,{
			x:craft.x,y:craft.y+(stage.calm?0:sin(t*1.9)*5),size:craft.size,t,boost:craft.boost,squash:craft.squash,calm:stage.calm,
			bank:stage.calm?0:clamp(craft.vx/520,-1,1)+sin(t*1.1)*.06+craft.wobble*sin(t*24)+spin,
		});
	}
	const trail=()=>{
		if(stage.calm||stage.rand()>.5)return;
		stage.bit({x:craft.x+(stage.rand()-.5)*craft.size*.5,y:craft.y+craft.size*.2,vy:60+speed*14,vx:(stage.rand()-.5)*30,size:craft.size*.09,life:.5,color:colors[0]});
	};

	/* One draw function per mode. */
	const paint={
		flight(g,dt,r){
			const narrow=stage.w<640,size=narrow?54:88,home=[stage.w/2,r.focus.y+r.focus.h*(narrow?.55:.5)];
			let[tx,ty]=home;
			if(ending){
				// Journey's end: the world's landmark, lit up, growing out of the distance.
				const f=r.focus,s=min(f.w/400,f.h/330)*(.3+.7*live);
				build.draw(g,{x:f.x+f.w/2,y:lerp(horizon*stage.h,f.y+f.h*.86,live),s,count:8,live});
				[tx,ty]=mid(r.focus);
				if(!stage.calm){tx+=sin(stage.t*.9)*f.w*.32;ty+=sin(stage.t*1.8)*f.h*.1-f.h*.22}
			}else if(passing&&passing.k<1){
				const[rx,ry]=ringOf(r.answers[passing.i]);
				const k=passing.good?1:.55;
				tx=lerp(home[0],rx,k);ty=lerp(home[1],ry,k);
			}else if(gates&&aimed>=0){
				const[rx,ry]=ringOf(r.answers[aimed]);
				tx=lerp(home[0],rx,.9);ty=home[1]-(narrow&&aimed<2?40:0)+(ry-home[1])*.04;
			}else if(steer!==null)tx=clamp(steer,size,stage.w-size);
			if(gates&&!ending)r.answers.forEach((a,i)=>{if(a.w)drawGate(g,i,a,gates)});
			moveCraft(dt,tx,ty,size*(ending?.7:1)*(passing?.good&&passing.k<1?.72:1));
			trail();
			paintCraft(g);
		},
		duel(g,dt,r){
			const f=r.focus,s=env.state(),wideView=f.w>330,size=min(f.h*.74,f.w*(wideView?.6:.52)),
			rx=f.x+f.w*(ending?.5:.6),
			ry=f.y+f.h*.95,
			cx=f.x+(ending?f.w*.16:f.w*.12),
			cy=f.y+f.h*(ending?.3:.62);
			if(ending&&!stage.calm)rival.hop=max(0,sin(stage.t*4.4))*.45;
			const look=[clamp((craft.x-rx)/220,-1,1),clamp((craft.y-ry+size*.6)/200,-.8,.8)];
			light(g,W.rival.e,rx,ry-size*.55,size*.9,ending?.35:.14);
			rival.draw(g,{x:rx,y:ry,size,look,power:ending?1:s.power,dt});
			moveCraft(dt,cx,cy,clamp(f.w*.14,38,62));
			if(s.move==="charge"&&!ending){
				light(g,W.spark[0],craft.x,craft.y,craft.size*(1.5+sin(stage.t*6)*.12),.7);
				if(stage.rand()<.4){const a=stage.rand()*TAU;stage.bit({x:craft.x+cos(a)*70,y:craft.y+sin(a)*60,vx:-cos(a)*130,vy:-sin(a)*110,size:6,life:.45,color:W.spark[0],drag:1})}
			}
			paintCraft(g);
			if(s.active==="shield"){g.lineWidth=4;g.strokeStyle="#bff5e6";dot(g,craft.x,craft.y,craft.size*1.4,craft.size*1.15,"#8cf0dc38");g.stroke()}
			if(s.active==="double")for(const k of[0,PI])light(g,W.spark[0],craft.x+cos(stage.t*4+k)*craft.size*1.3,craft.y+sin(stage.t*4+k)*craft.size*.6,20,1);
			for(const o of orbs){
				if(o.k<=0||o.k>=1)continue;
				const[ax,ay,bx,by]=o.back?[rx+o.off*3,ry-size*1.2,rx,ry-size*.4]:[craft.x,craft.y,rx,ry-size*.55];
				const x=lerp(ax,bx,o.k)+sin(o.k*PI)*o.off,y=lerp(ay,by,o.k)-sin(o.k*PI)*60;
				light(g,o.color,x,y,o.back?24:46,1);dot(g,x,y,o.back?4:10,undefined,"#ffffff");
				if(!stage.calm)stage.bit({x,y,vx:(stage.rand()-.5)*40,vy:(stage.rand()-.5)*40,size:12,life:.35,color:o.color});
			}
		},
		build(g,dt,r){
			const f=r.focus,want=[f.x+f.w/2,f.y+f.h*(ending?.86:.97),min(f.w/400,f.h/(ending?330:236))];
			site=site&&!stage.calm?site.map((v,i)=>lerp(v,want[i],1-.004**dt)):want;
			const[x,y,s]=site;
			dot(g,x,y,190*s,15*s,"#081a284c");
			const st=env.state();
			build.draw(g,{x,y,s,count:st.count,live,lights:st.lights,dt});
			feel=max(0,feel-dt*1.3);
			const ex=ending?sin(stage.t*.7)*f.w*.34:lerp(-min(f.w*.4,330),0,ease.inOut(clamp(feel*1.4,0,1)));
			moveCraft(dt,x+(stage.calm?-f.w*.36:ex),f.y+f.h*(ending?.1:.2),clamp(f.w*.08,34,54));
			paintCraft(g);
		},
	};

	function draw(g,dt){
		const r=layout();
		speed=lerp(speed,goal,1-.08**dt);
		craft.boost=lerp(craft.boost,goal>4?1:0,.12);
		const still=mode==="flight"?1:.12,
		o={horizon,x:mode==="flight"&&craft.x!==null?clamp((craft.x-stage.w/2)/(stage.w/2),-1,1)*.8:sin(stage.t*.16)*.3,speed:speed*still,dt,sides:mode==="flight"?0:2.2,front:stage.w>640};
		land.draw(g,o);
		paint[mode](g,dt,r);
		land.drawFront(g,o);
		stage.drawBits();
		if(ending&&!stage.calm){
			party-=dt;
			if(party<0){
				party=.9+stage.rand()*.7;
				const f=r.focus,x=f.x+f.w*(.15+stage.rand()*.7),y=f.y+f.h*(.1+stage.rand()*.3);
				stage.bit({kind:"ring",x,y,size:90,life:.8,color:colors[0]});
				stage.burst(x,y,20,colors,230,{g:130,life:1.2});
			}
		}
	}

	return{
		draw,
		aim(i){if(i!==aimed){aimed=i;if(i>=0)sound.play("aim")}if(rival&&!ending)rival.lean=i>=0?(i%2?.2:-.2):0;stage.poke(500)},
		steer(x){steer=x},
		ask(){
			passing=null;aimed=-1;steer=null;goal=2.2;
			gates=0;
			stage.tween(1000,(k)=>{gates=max(.001,k)},(k)=>k);
			if(rival)rival.mood=env.state().power>.35?"idle":"tired";
			sized="";
		},
		/** Returns how long to wait before the explanation card, in ms. */
		act({correct,place,hit=0,back=0,shielded=false,piece=-1,from,to}){
			if(mode==="flight"){
				passing={i:place,k:0,good:correct};
				const[x,y,size]=ringOf(rects().answers[place]);
				if(correct){
					goal=13;
					sound.play("fly");
					stage.tween(520,(k)=>{passing.k=k},ease.in,330);
					stage.after(calmMs(430),()=>{stage.burst(x,y,34,colors,420);stage.bit({kind:"ring",x,y,size:size*2.4,life:.6,color:"#ffffff"});stage.shake=5});
					return calmMs(980);
				}
				goal=1;
				sound.play("miss");
				craft.wobble=.5;
				stage.tween(420,(k)=>{passing.k=k},ease.out,200);
				for(let i=0;i<10;i++)stage.bit({kind:"puff",x:x+(stage.rand()-.5)*size,y:y+(stage.rand()-.5)*size,vx:(stage.rand()-.5)*90,vy:-20,size:size*.5,life:.9,color:"#ffffff",alpha:.5});
				return calmMs(700);
			}
			if(mode==="duel"){
				const n=correct?min(6,max(1,hit)):shielded?0:back;
				orbs=Array.from({length:n},(_,i)=>({k:0,off:(i-(n-1)/2)*46,back:!correct,color:correct?W.spark[i%2]:W.rival.e}));
				orbs.forEach((o,i)=>stage.tween(440,(k)=>{o.k=k},ease.in,180+i*90));
				rival.lean=0;
				if(correct){
					sound.play("charge");
					craft.squash=.25;
					stage.after(calmMs(610),()=>{
						const f=rects().focus;
						const[x,y]=[f.x+f.w*.6,f.y+f.h*.5];
						rival.mood="hurt";sound.play("hit");stage.shake=4+n*2;
						stage.tween(620,(k)=>{rival.squash=sin(k*PI*3)*(1-k);rival.lean=(1-k)*.9});
						stage.burst(x,y,16+n*9,colors,330);stage.bit({kind:"ring",x,y,size:130,life:.6,color:"#ffffff"});
					});
					return calmMs(1250);
				}
				sound.play("miss");
				craft.wobble=.5;
				rival.mood=shielded?"tired":"sly";
				stage.tween(620,(k)=>{rival.hop=sin(k*PI)*(shielded?0:.7)});
				return calmMs(850);
			}
			if(correct){
				feel=1;
				if(piece>=0){
					sound.play("tap");
					build.place(from,to,()=>{
						const f=rects().focus;
						sound.play("land");stage.shake=4;
						for(let i=0;i<14;i++)stage.bit({kind:"puff",x:f.x+f.w*(.3+stage.rand()*.4),y:f.y+f.h*.94,vx:(stage.rand()-.5)*220,vy:-20-stage.rand()*30,size:15,life:.8,color:"#ffffff",alpha:.45});
						stage.burst(f.x+f.w/2,f.y+f.h*.55,22,colors,280);
					});
				}else sound.play("special");
				return calmMs(1000);
			}
			sound.play("miss");
			craft.wobble=.6;
			return calmMs(550);
		},
		finale(){
			ending=true;passing=null;build||=createBuild(stage,W);orbs=[];goal=5;sized=`${stage.w}x${stage.h}`;
			sound.play("finale");
			stage.tween(1500,(k)=>{live=max(.01,k);if(rival)rival.friend=clamp(k*1.6,0,1)},ease.out,200);
			if(rival){rival.mood="happy";rival.lean=0;rival.squash=0}
			const f=rects().focus;
			stage.after(250,()=>stage.confetti(f.x+f.w/2,f.y+f.h*.7,60,[...colors,"#ee7f63","#1fa6a2"],560));
			if(mode==="flight")stage.tween(900,(k)=>{spin=k<1?k*TAU/.42:0},ease.inOut,500);
		},
	};
}
