/* Three small pictures for the mode picker. */
import{rng}from"./run.mjs";
import{layer,light}from"./stage.mjs";
import{pen}from"./land.mjs";
import{createScenery}from"./scenery.mjs";
import{drawCraft}from"./craft.mjs";
import{createRival}from"./rival.mjs";
import{createBuild}from"./builds.mjs";

export function postcards(W){
	const w=340,h=190,still={w,h,t:1.2,calm:true,lite:false,scale:1.5,rand:rng(3),bit(){}},
	land=createScenery(still,W),
	o={horizon:.6,x:0,speed:0,dt:.016,sides:.4,front:false},
	paint=(fn)=>layer(w,h,1.5,(g)=>{land.draw(g,o);fn(g);land.drawFront(g,o)});
	return[
		paint((g)=>{
			for(const[x,y,r]of[[236,74,34],[120,86,20]]){
				light(g,W.ring[0],x,y,r*2,.6);
				for(const[c,lw]of[[W.ring[1],r*.28],[W.ring[0],r*.18]]){pen(g,c,lw);g.arc(x,y,r,0,7);g.stroke()}
			}
			drawCraft(g,W.craft,{x:172,y:132,size:62,bank:.5,t:1,boost:.8,calm:true});
		}),
		paint((g)=>{
			const r=createRival(still,W.rival);
			r.mood="sly";
			r.draw(g,{x:214,y:184,size:164,look:[-.8,.2],power:1,dt:1});
			drawCraft(g,W.craft,{x:66,y:118,size:44,bank:.3,t:1,boost:.5,calm:true});
		}),
		paint((g)=>createBuild(still,W).draw(g,{x:170,y:180,s:.74,count:8,live:1})),
	];
}
