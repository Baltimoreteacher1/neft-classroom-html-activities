/* The rules of the game, with no DOM, canvas or clock: question order, grading, stars, the duel and saved data.
   Grading compares the picked option with the data. Animation and speed never change a result. */
const{min,max,floor}=Math;
export const MODES=["flight","duel","build"];
export const LEVELS=["regular","challenge"];
export const MOVES={steady:{hit:1,miss:1},charge:{hit:2,miss:2}};
export const SPECIALS=["shield","double","reveal"];

export function rng(seed){
	let s=seed>>>0||1;
	return()=>{
		s=(s+0x6d2b79f5)>>>0;
		let t=Math.imul(s^(s>>>15),1|s);
		t=(t+Math.imul(t^(t>>>7),61|t))^t;
		return((t^(t>>>14))>>>0)/4294967296;
	};
}

export function shuffle(list,rand){
	const out=[...list];
	for(let i=out.length-1;i>0;i-=1){
		const j=floor(rand()*(i+1));
		[out[i],out[j]]=[out[j],out[i]];
	}
	return out;
}

/** Answer options for a round. opt 0 is the key, 1-3 are the wrong answers; `slot` is where the key sits. */
function placeOptions(round,slot,rand){
	const wrong=shuffle(round.wrong.map((_,i)=>i+1),rand);
	wrong.splice(min(slot,wrong.length),0,0);
	return wrong;
}

/** First play keeps the easy-to-hard order. Replays shuffle inside each half, so it still warms up first. */
function orderRounds(count,rand,previous){
	const base=Array.from({length:count},(_,i)=>i);
	if(!previous)return base;
	const half=Math.ceil(count/2);
	let order=base;
	for(let i=0;i<12;i++){
		order=[...shuffle(base.slice(0,half),rand),...shuffle(base.slice(half),rand)];
		if(count<3||order.join()!==previous.join())break;
	}
	return order;
}

export function createRun(rounds,{seed=1,previous=null}={}){
	const rand=rng(seed),order=orderRounds(rounds.length,rand,previous),
	slots=shuffle(order.map((_,i)=>i%4),rand),
	queue=order.map((index,i)=>({index,again:false,opts:placeOptions(rounds[index],slots[i],rand)})),
	results=rounds.map(()=>({misses:0,back:null}));
	const run={
		order,queue,results,pos:0,tried:[],solved:false,
		total:rounds.length,
		get current(){return queue[run.pos]||null},
		get round(){return run.current&&rounds[run.current.index]},
		get done(){return run.pos>=queue.length},
		get last(){return run.pos===queue.length-1},
		/** Rounds finished so far, not counting returns. */
		get cleared(){
			return queue.slice(0,run.pos+(run.solved?1:0)).filter((q)=>!q.again).length;
		},
		/** `place` is the answer's position on screen. Returns null when that answer cannot be picked now. */
		answer(place){
			const opt=run.current?.opts[place];
			if(opt===undefined||run.solved||run.tried.includes(place))return null;
			const{again,index}=run.current;
			const first=run.tried.length===0,result=results[index],round=rounds[index];
			if(opt===0){
				run.solved=true;
				if(again)result.back=first;
				return{correct:true,first,again,why:round.why,whyEs:round.whyEs||round.why};
			}
			run.tried.push(place);
			if(!again&&first){
				const at=min(queue.length,run.pos+4),key=run.current.opts.indexOf(0);
				queue.splice(at,0,{index,again:true,opts:placeOptions(round,(key+1+floor(rand()*3))%4,rand)});
			}
			result.misses+=1;
			const wrong=round.wrong[opt-1];
			return{correct:false,first,again,why:wrong.why,whyEs:wrong.whyEs||wrong.why};
		},
		/** Reveal: a wrong answer that is still open, or -1 when it would leave only the key. */
		hint(){
			const open=run.current.opts.map((o,i)=>(o&&!run.tried.includes(i)?i:-1)).filter((i)=>i>=0);
			if(run.solved||open.length<2)return-1;
			return open[floor(rand()*open.length)];
		},
		next(){
			if(!run.solved)return false;
			run.pos+=1;
			run.tried=[];
			run.solved=false;
			return!run.done;
		},
		firstTry:()=>results.filter((r)=>r.misses===0).length,
		stars(){
			const score=results.reduce((sum,r)=>sum+(r.misses===0?1:r.back?.5:0),0)/results.length;
			return score>=.87?3:score>=.55?2:1;
		},
		review:()=>order.filter((i)=>results[i].misses>0),
	};
	return run;
}

/* The duel. The rival cannot run out before the last question and always runs out on it, so choices change the
   size of the finish, never whether the student wins. The special meter waits after a miss; it never drops. */
/** Eight questions give 20 power; a shorter set gives less, so the choices still count. */
export function createDuel(total=8){
	const full=Math.round(total*2.5);
	const duel={
		full,power:full,meter:0,special:null,active:null,choose:false,
		use(){
			if(!duel.special||duel.active)return null;
			duel.active=duel.special;
			duel.special=null;
			return duel.active;
		},
		resolve({correct,first,last},move){
			const plan=MOVES[move]||MOVES.steady,before=duel.power;
			let shielded=false;
			if(correct){
				const hit=first?plan.hit*(duel.active==="double"?2:1):1;
				duel.power=last?0:max(1,duel.power-hit);
				if(first&&!last&&!duel.special){
					duel.meter+=1;
					if(duel.meter>=2){duel.meter=0;duel.choose=true}
				}
				duel.active=null;
			}else if(duel.active==="shield"){
				shielded=true;
			}else{
				duel.power=min(full,duel.power+(first?plan.miss:1));
			}
			return{from:before,to:duel.power,shielded,grand:correct&&last&&before<=full*.4};
		},
		pick(name){
			if(!duel.choose||!SPECIALS.includes(name))return false;
			duel.special=name;
			duel.choose=false;
			return true;
		},
	};
	return duel;
}

/* Saved data: { v: 1, plays, best: { regular: { flight: 3 }, challenge: {} }, time: { regular: 84 } }.
   Anything unexpected is dropped, so an old or broken record can never stop the game. */
export function cleanSave(raw){
	const out={v:1,plays:0,best:{regular:{},challenge:{}},time:{}};
	if(!raw||typeof raw!=="object")return out;
	if(Number.isInteger(raw.plays)&&raw.plays>0)out.plays=raw.plays;
	for(const level of LEVELS){
		for(const mode of MODES){
			const stars=raw.best?.[level]?.[mode];
			if([1,2,3].includes(stars))out.best[level][mode]=stars;
		}
		const time=raw.time?.[level];
		if(Number.isFinite(time)&&time>0)out.time[level]=Math.round(time);
	}
	return out;
}

export function recordRun(save,{level,mode,stars,time}){
	const next=cleanSave(save);
	next.plays+=1;
	next.best[level][mode]=max(next.best[level][mode]||0,stars);
	if(time>0)next.time[level]=min(next.time[level]||Infinity,max(1,Math.round(time)));
	return next;
}
