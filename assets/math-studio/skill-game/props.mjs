/* Things that fly past the craft. Each painter fills a 200 x 240 box standing on y = 236. */
import{TAU,mix,rgba}from"./stage.mjs";
import{box,cloud,dot,fade,line,pale,palm,path,pen,rect}from"./land.mjs";

const B=236;
const blade=(g,x,h,lean,w,fill)=>{
	g.beginPath();
	g.moveTo(x-w,B);
	g.bezierCurveTo(x-w*2,B-h*.4,x+lean+w,B-h*.7,x+lean,B-h);
	g.bezierCurveTo(x+lean+w*2,B-h*.6,x+w*.4,B-h*.3,x+w,B);
	g.fillStyle=fill;
	g.fill();
};
function tower(g,rand,a,lit){
	const w=74+rand()*30,h=200+rand()*24,x=100-w/2;
	box(g,x,B-h,w,h,[10,10,0,0],fade(g,B-h,B,[pale(a,.16),a,mix(a,"#0a1a28",.5)],x,x+w));
	rect(g,"#08182659",x+w*.66,B-h+6,w*.34,h);
	for(let y=B-h+16;y<B-14;y+=15){
		for(let k=0;k<5;k++){
			rect(g,rand()<.62?rgba(lit,.55+rand()*.45):"#0a1e2e80",x+9+(k*(w-18))/5,B-(y-(B-h))-10,(w-18)/5-4,8);
		}
	}
	rect(g,lit,x,B-h+5,w,3);
	g.fillRect(98,B-h-14,3,14);
	dot(g,99.5,B-h-15,4,4,"#ff9b7d");
}
function rock(g,rand,a,lit,dark,tall=.6){
	const h=230*tall;
	path(g,[18,B,34,B-h*.55,70,B-h*.9,104,B-h,146,B-h*.7,176,B-h*.3,186,B],fade(g,B-h,B,[a,dark]));
	path(g,[70,B-h*.9,104,B-h,92,B-h*.5,58,B-h*.3,34,B-h*.55],lit);
	path(g,[104,B-h,146,B-h*.7,128,B-h*.34,92,B-h*.5],rgba(lit,.35));
}
function berg(g,tall){
	const h=tall?210:130;
	path(g,[14,B,30,B-h*.5,76,B-h,112,B-h*.78,142,B-h*.86,184,B-h*.3,190,B],fade(g,B-h,B,["#ffffff","#bfe6e6","#4fa0b0"]));
	path(g,[76,B-h,112,B-h*.78,104,B-h*.3,120,B,70,B,86,B-h*.44],"#2f7d9257");
	path(g,[142,B-h*.86,184,B-h*.3,190,B,150,B],"#21607666");
}
function trunk(g,w,h,c){
	path(g,[100-w*1.7,B,100-w*.6,B-26,100-w*.5,B-h,100+w*.5,B-h,100+w*.6,B-26,100+w*1.7,B],fade(g,0,0,[mix(c,"#ffe1a0",.35),c,mix(c,"#0f2a22",.5)],100-w,100+w));
}
function crown(g,blobs,c,lit){
	for(const[x,y,r]of blobs)dot(g,x,y+r*.16,r,r,mix(c,"#0f2a2a",.35));
	for(const[x,y,r]of blobs)dot(g,x,y,r*.96,r*.92,fade(g,y-r,y+r,[mix(c,lit,.55),c,rgba(c,0)],x-r*.4,x+r*.3));
}

export const PROPS={
	isle(g,rand){
		path(g,[14,120,40,168,70,186,96,232,120,190,158,170,188,120],fade(g,120,232,["#b98a5e","#7d5a43","#5d6f70"]));
		path(g,[60,130,74,180,96,228,92,150],"#ffecbe4c");
		dot(g,101,118,90,20,"#4f9c63");
		dot(g,98,112,84,15,"#8ccf76");
		crown(g,[[62,84,24],[84,70,28],[44,98,17]],"#3f8f5f","#ffefa6");
		box(g,118,80,34,32,3,"#fff3dc");
		path(g,[110,82,135,56,160,82],"#ee7f63");
		rect(g,"#17324d",130,94,10,18);
	},
	cloud(g,rand){cloud(g,100,190,52,"#ffffff","#a9d3d6",rand)},
	balloon(g){
		dot(g,100,78,62,68,fade(g,0,0,["#ffe6a6","#f2c15b","#c9852c"],40,165));
		g.save();
		dot(g,100,78,62,68);
		g.clip();
		dot(g,100,78,34,70,"#ee7f63");
		dot(g,94,78,14,70,"#ffb196");
		g.restore();
		line(g,"#5b4634",2,66,136,86,188);line(g,"#5b4634",2,134,136,114,188);
		box(g,82,186,36,28,6,fade(g,186,214,["#c98d54","#7e4f2c"]));
	},
	spire(g,rand){
		path(g,[44,B,58,150,66,70,84,30,122,26,138,80,146,160,168,B],fade(g,0,0,["#e59a66","#b85e3e","#743323"],50,160));
		for(let y=60;y<220;y+=27){g.fillStyle="#5a261a47";path(g,[60,y,144,y+5,146,y+12,58,y+8]);g.fill()}
		path(g,[84,30,122,26,118,34,88,38],"#ffd9a0");
	},
	cactus(g){
		const arm=(x,y,w,h)=>box(g,x,y,w,h,w/2,fade(g,0,0,["#8fce8a","#2f8a69","#1c5a4c"],x,x+w));
		arm(84,60,34,180);
		arm(44,100,24,64);arm(44,140,56,24);
		arm(136,80,24,60);arm(104,118,56,24);
		dot(g,101,58,10,7,"#ff9b7d");
	},
	arch(g){
		g.beginPath();
		g.moveTo(8,B);g.lineTo(20,110);g.quadraticCurveTo(50,40,110,44);g.quadraticCurveTo(176,52,184,130);g.lineTo(194,B);g.lineTo(150,B);
		g.quadraticCurveTo(156,118,104,108);g.quadraticCurveTo(58,112,62,B);g.closePath();
		g.fillStyle=fade(g,40,B,["#f0ae74","#b85e3e","#7a3826"]);
		g.fill();
		pen(g,"#ffdca6",5);g.moveTo(22,108);g.quadraticCurveTo(52,42,110,47);g.stroke();
	},
	tower(g,rand){tower(g,rand,"#1d5f70","#ffdc8f")},
	tower2(g,rand){tower(g,rand,"#2b6f79","#8ff5e2")},
	lamp(g){
		rect(g,"#0d2b3d",95,60,9,176);
		box(g,60,52,80,12,6,"#0d2b3d");
		dot(g,66,70,20,14,"#fff2c4");dot(g,134,70,20,14,"#fff2c4");
	},
	berg(g){berg(g,true)},
	berg2(g){berg(g,false)},
	pine(g){
		trunk(g,9,60,"#5b4634");
		for(let i=0;i<4;i++){
			const y=200-i*44,w=74-i*15;
			path(g,[100-w,y,100,y-74,100+w,y,100,y+12],fade(g,0,0,["#3f8d88","#17525e"],40,150));
			path(g,[100-w,y,100,y-74,100+w*.3,y-40,100-w*.35,y-12],"#f4fffb");
		}
	},
	tree(g){
		trunk(g,15,150,"#6e4a30");
		crown(g,[[56,96,40],[146,92,38],[100,62,50],[76,48,32],[126,50,32]],"#3c8a55","#fff2a0");
	},
	tree2(g){
		trunk(g,10,130,"#5d4a34");
		crown(g,[[100,128,44],[100,84,36],[100,46,24]],"#5fa553","#fff6a8");
	},
	fern(g){for(let i=0;i<9;i++)blade(g,100+(i-4)*7,90+(4-Math.abs(i-4))*22,(i-4)*19,8,i%2?"#2f7a50":"#7cc065")},
	kelp(g){
		[[54,170,22,"#176a63"],[146,190,-26,"#176a63"],[84,224,-18,"#2fa07c"],[118,206,24,"#4cbf8b"],[100,150,8,"#8fdc9a"]].forEach(([x,h,l,c])=>{
			blade(g,x,h,l,9,fade(g,B-h,B,[mix(c,"#e8ffd0",.35),c,"#0f4c56"]));
			for(let k=.3;k<.9;k+=.2)dot(g,x+l*k*k,B-h*k,13,5,mix(c,"#e8ffd0",.15));
		});
	},
	coral(g){
		g.lineCap="round";
		const grow=(x,y,a,len,w)=>{
			const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len;
			g.lineWidth=w;
			g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();
			if(w>6){grow(ex,ey,a-.45,len*.8,w*.72);grow(ex,ey,a+.42,len*.74,w*.7)}
		};
		g.strokeStyle="#b34a35";grow(103,B,-Math.PI/2,58,22);
		g.strokeStyle="#ff9b78";grow(97,B-4,-Math.PI/2,56,13);
		dot(g,48,B-14,30,24,fade(g,B-40,B,["#ffe0a0","#c98a3a"]));dot(g,160,B-10,24,18,fade(g,B-30,B,["#a7f0d8","#2b8f8c"]));
	},
	arch2(g){
		rock(g,null,"#2f8791","#7fd0c4","#123f58",.72);
		dot(g,100,B-30,30,44,"#0f3a55");
		dot(g,60,B-6,26,12,"#ff9b78");dot(g,150,B-6,20,10,"#f2c15b");
	},
	crystal(g){
		[[70,130,-24,20],[132,150,26,20],[100,220,0,28]].forEach(([x,h,l,w])=>{
			path(g,[x-w,B,x+l-w*.8,B-h*.78,x+l,B-h,x+l+w*.8,B-h*.72,x+w,B],fade(g,B-h,B,["#d8fff2","#3fc2b4","#12596a"]));
			path(g,[x+l,B-h,x+l+w*.8,B-h*.72,x+w,B,x+l*.4+4,B],"#08324266");
		});
	},
	rock(g,rand){rock(g,rand,"#3c7f86","#a5e6d6","#103145",.5)},
	rock2(g,rand){rock(g,rand,"#a5714c","#ffd69c","#1e5f70",.42)},
	dish(g){
		path(g,[84,B,96,140,106,140,120,B],"#c9d8d4");
		dot(g,102,110,62,42,"#7f9dab");
		dot(g,98,104,58,38,fade(g,66,142,["#6d8c98","#f7f4ec"]));
		line(g,"#f2c15b",5,98,104,78,58);
		dot(g,78,56,8,8,"#ee7f63");
	},
	palm(g){palm(g,92,B,138,"#235f52","#6fb66a",.35)},
	sail(g){
		path(g,[104,30,104,186,172,180],fade(g,0,0,["#fffaf0","#f3c48d"],104,172));
		path(g,[96,50,96,184,44,178],"#ee7f63");
		path(g,[28,196,174,192,150,B,52,B],fade(g,192,B,["#2b8d95","#12475a"]));
		rect(g,"#5b4634",98,24,5,172);
	},
};

export function paintPatch(g,kind,a,b){
	if(kind==="puff"){dot(g,64,38,60,22,b);dot(g,40,30,32,18,a);dot(g,76,26,40,22,a);dot(g,104,34,22,13,a);return}
	if(kind==="glint"){[[64,32,58],[40,42,26],[90,20,26]].forEach(([x,y,w])=>dot(g,x,y,w,2.6,a));return}
	if(kind==="crater"){dot(g,64,33,52,18,b);dot(g,64,36,50,17,a);return}
	if(kind==="dash"){path(g,[60,6,68,6,72,58,56,58],a);return}
	const f=g.createRadialGradient(64,64,4,64,64,60);
	f.addColorStop(0,rgba(a,.85));f.addColorStop(.7,rgba(a,.45));f.addColorStop(1,rgba(a,0));
	g.save();g.scale(1,.5);g.beginPath();g.arc(64,64,60,0,TAU);g.fillStyle=f;g.fill();g.restore();
	dot(g,46,24,16,3,rgba(b,.6));dot(g,84,40,11,2,rgba(b,.5));
}
