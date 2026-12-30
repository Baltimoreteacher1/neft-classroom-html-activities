/* The student's craft from behind: one rig, eight looks. 100 units is half the wing span. */
import{TAU,light,mix,rgba}from"./stage.mjs";
import{box,dot,fade,line,pale,path,pen}from"./land.mjs";

const orb=(g,x,y,r,a,b,ry=r)=>{
	dot(g,x,y,r,ry,fade(g,y-ry,y+ry,[pale(a,.45),a,b],x-r*.6,x+r*.5));
	pen(g,"#ffffff8c",r*.07);
	g.ellipse(x,y,r*.86,ry*.86,0,Math.PI*1.08,Math.PI*1.62);
	g.stroke();
};
/** A wing that runs from the body to a tip on each side, with a lit top edge. */
function wings(g,y,span,root,tip,drop,c,trim){
	for(const s of[-1,1]){
		const f=fade(g,0,0,[pale(c.a,s<0?.3:.05),c.a,c.b],s*14,s*span);
		path(g,[s*12,y-root,s*span,y+drop-tip,s*(span+4),y+drop+tip*.4,s*span*.94,y+drop+tip,s*12,y+root],f);
		path(g,[s*span*.7,y+drop*.7-tip-root*.1,s*span*.84,y+drop*.84-tip*1.02,s*span*.82,y+drop*.82+tip*1.02,s*span*.68,y+drop*.68+tip*1.1],trim);
		line(g,"#ffffff99",1.6,s*14,y-root,s*span,y+drop-tip);
	}
}
function prop(g,x,y,r,t,calm){
	g.save();
	g.translate(x,y);
	g.globalAlpha*=.32;
	dot(g,0,0,r,r,"#f7f4ec");
	g.globalAlpha*=2.2;
	g.rotate(calm?.5:t*23);
	for(let i=0;i<3;i++){g.rotate(TAU/3);dot(g,r*.5,0,r*.5,r*.09,"#5c7480")}
	g.restore();
	dot(g,x,y,r*.13,r*.13,"#17324d");
}
function flame(g,x,y,r,t,boost,calm){
	const k=1+boost*1.1+(calm?0:Math.sin(t*31+x)*.12);
	dot(g,x,y,r,r*.9,"#17324d");
	light(g,"#ffb14e",x,y,r*2.6*k,.9);
	dot(g,x,y,r*.72,r*.66,"#ffd88a");
	dot(g,x,y,r*.4,r*.36,"#ffffff");
}
/** The pilot, from behind: helmet, stripe and a scarf that flaps. */
function pilot(g,y,t,c,calm){
	const f=calm?0:Math.sin(t*9)*4;
	g.lineCap="round";
	pen(g,c.c==="#f2c15b"?"#ee7f63":c.c,6);
	g.moveTo(4,y+13);
	g.quadraticCurveTo(20,y+10+f,34,y+17-f);
	g.stroke();
	orb(g,0,y,14,"#f7f4ec","#8ba6ae");
	box(g,-3,y-13.5,6,20,3,"#ee7f63");
	g.lineCap="butt";
}

const KINDS={
	plane(g,c,o){
		wings(g,6,100,7,3.5,-8,c,c.c);
		if(c.skis)for(const s of[-1,1]){line(g,"#5c7480",3,s*18,20,s*27,43);box(g,s*27-4,42,8,5,2,c.c)}
		for(const s of[-1,1]){orb(g,s*46,8,11,c.a,c.b);prop(g,s*46,8,20,o.t,o.calm)}
		path(g,[-4,0,0,-58,9,-58,6,0],fade(g,-58,0,[c.c,c.a]));
		wings(g,-6,40,4,2,-3,c,c.c);
		orb(g,0,8,25,c.a,c.b,27);
		pilot(g,-20,o.t,c,o.calm);
		flame(g,0,13,8,o.t,o.boost,o.calm);
	},
	biplane(g,c,o){
		wings(g,22,82,6,4,-4,c,c.c);
		for(const s of[-1,1])for(const x of[38,66])line(g,"#f7e3b0",2.6,s*x,18,s*(x+4),-36);
		orb(g,0,8,25,c.a,c.b,28);
		pilot(g,-18,o.t,c,o.calm);
		wings(g,-38,100,6,4,-5,c,c.c);
		path(g,[-3,10,0,-30,10,-30,7,10],c.c);
		wings(g,6,36,4,2,-2,c,c.c);
		for(const s of[-1,1]){line(g,"#5b4634",3,s*10,30,s*20,46);orb(g,s*21,48,7,"#5b4634","#2c2420")}
		prop(g,0,12,12,o.t,o.calm);
	},
	hover(g,c,o){
		light(g,c.c,0,44,90,.7+o.boost*.3,.32);
		path(g,[-86,6,-66,-10,66,-10,86,6,80,32,-80,32],fade(g,-10,32,[pale(c.a,.4),c.a,c.b]));
		path(g,[-52,-10,-36,-42,36,-42,52,-10],fade(g,-42,-10,["#17465a","#8fe5dc"]));
		pilot(g,-21,o.t,c,o.calm);
		path(g,[-52,-10,-36,-42,-28,-42,-42,-10],c.a);
		path(g,[52,-10,36,-42,28,-42,42,-10],c.b);
		line(g,"#ffffffb2",2,-36,-42,36,-42);
		for(const s of[-1,1]){
			box(g,s*58-17,2,34,11,5,"#ff8b70");light(g,"#ff8b70",s*58,7,26,.5);
			path(g,[s*74,-6,s*98,-26,s*100,-14,s*84,8],c.b);
			flame(g,s*40,30,10,o.t+s,o.boost,o.calm);
		}
		box(g,-22,4,44,16,4,"#17324d");box(g,-16,10,32,3,1,c.c);
	},
	sub(g,c,o){
		path(g,[-10,-26,-7,-56,16,-56,20,-26],fade(g,0,0,[pale(c.a,.3),c.a,c.b],-10,20));
		line(g,"#7da3ab",5,6,-54,6,-72,18,-72);dot(g,19,-72,4,4,"#a9ecdc");
		for(const s of[-1,1]){path(g,[s*44,4,s*92,-8,s*97,10,s*46,22],fade(g,0,0,[c.c,mix(c.c,"#5a2a1c",.45)],s*40,s*96));line(g,"#ffffff8c",2,s*44,4,s*92,-8)}
		orb(g,0,6,54,c.a,c.b,44);
		for(const s of[-1,1]){dot(g,s*30,-4,10,10,c.b);dot(g,s*30,-4,7,7,"#ffefa6");light(g,"#ffefa6",s*30,-4,22,.55)}
		path(g,[-5,-40,0,-60,6,-40,5,48,-5,48],c.c);
		path(g,[-44,8,44,8,36,17,-36,17],mix(c.c,"#5a2a1c",.2));
		prop(g,0,14,27,o.t*.6,o.calm);
	},
	rocket(g,c,o){
		for(const s of[-1,1]){
			path(g,[s*26,-8,s*92,26,s*90,40,s*26,30],fade(g,0,0,[pale(c.a,.3),c.a,c.b],s*20,s*92));
			path(g,[s*66,13,s*92,26,s*90,40,s*66,36],c.c);
			line(g,"#ffffffb2",2,s*26,-8,s*92,26);
		}
		orb(g,0,2,36,c.a,c.b,38);
		path(g,[-5,-16,0,-70,12,-70,6,-4],fade(g,-70,0,[c.c,mix(c.c,"#5a2a1c",.35)]));
		dot(g,0,-20,21,13,"#1a6170");pilot(g,-24,o.t,c,o.calm);
		for(const[x,y,r]of[[-17,16,12],[17,16,12],[0,-1,11]])flame(g,x,y,r,o.t+x,o.boost,o.calm);
	},
	dragonfly(g,c,o){
		const f=o.calm?0:Math.sin(o.t*26);
		for(const s of[-1,1])for(const[a,len,w]of[[-.42,100,17],[.12,84,14]]){
			g.save();
			g.scale(s,1);
			g.rotate(a+f*.16*(a<0?1:-1));
			dot(g,10+len/2,0,len/2,w,fade(g,0,0,["#ffffffd9","#bef5e180",rgba(c.c,.75)],10,len));
			line(g,"#0e5f6399",1.6,8,0,len,-3);line(g,"#0e5f6366",1.2,20,0,len*.7,10);
			g.restore();
		}
		orb(g,0,4,27,c.a,c.b,29);
		pilot(g,-21,o.t,c,o.calm);
		for(const y of[2,13])line(g,c.c,3,-24,y,24,y);
		orb(g,0,24,12,c.c,"#a8701a");
		light(g,"#fff2a0",0,26,24+o.boost*20,.8);
	},
	glider(g,c,o){
		for(const s of[-1,1]){
			const f=o.calm?0:Math.sin(o.t*5+s)*2;
			path(g,[0,-46,s*100,-20+f,s*84,-6,s*60,-14,s*36,-4,0,-16],fade(g,0,0,[pale(c.a,s<0?.45:.1),c.a,c.b],0,s*100));
			path(g,[0,-46,s*50,-33+f/2,s*46,-8,s*36,-4,0,-16],rgba(c.c,.85));
			line(g,"#ffffffbf",2,0,-46,s*100,-20+f);
			line(g,"#5c7480",1.6,s*40,-20,s*14,26);
		}
		line(g,"#e9f0ec",3.4,-24,28,24,28);line(g,"#5c7480",2,0,-40,0,0);
		path(g,[-13,2,13,2,10,34,-10,34],fade(g,0,0,["#38b9b2","#0e5f63"],-13,13));
		for(const s of[-1,1]){line(g,"#1fa6a2",6,s*11,6,s*22,27);line(g,"#17324d",8,s*5,32,s*6,54)}
		pilot(g,-8,o.t,c,o.calm);
	},
};

/** o: { x, y, size (half span in px), bank -1..1, t, boost 0..1, squash, calm } */
export function drawCraft(g,spec,o){
	const s=o.size/100,q=o.squash||0;
	g.save();
	g.translate(o.x,o.y);
	g.rotate((o.bank||0)*.42);
	g.transform(1,(o.bank||0)*.06,0,1,0,0);
	g.scale(s*(1+q),s*(1-q));
	KINDS[spec.kind](g,spec,{t:o.t,boost:o.boost||0,calm:o.calm});
	g.restore();
}
