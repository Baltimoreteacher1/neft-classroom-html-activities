/* Learning Lab skill game: one mount, three modes, fed by a lesson's own eight rounds.
   The DOM owns the question, answers and results. The canvas behind it is decoration. */
import{MODES,createDuel,createRun,cleanSave,recordRun}from"./run.mjs";
import{gameSession,resumeMarkup}from"../game-session.mjs";
import{createStage}from"./stage.mjs";
import{createScene}from"./scenes.mjs";
import{createSound}from"./sound.mjs";
import{worldFor}from"./worlds.mjs";
import{cardHtml,endHtml,frameHtml,pickHtml,playHtml,stopHtml,movesHtml,optionText}from"./view.mjs";
import{clockText,mathHtml,say,tr}from"./strings.mjs";
import{postcards}from"./postcards.mjs";

const GRID={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};

export function mountSkillGame(host,options){
	const W=worldFor(options.unit),quiet=matchMedia("(prefers-reduced-motion: reduce)");
	let{level,rounds}=options;
	let save=cleanSave(options.saved),screen="pick",mode="flight",calm=quiet.matches,speedRun=false,
	run,duel,scene,order,card,phase,move,removed,clock,stars,grand,lights,spoken,
	seed=options.seed||(Date.now()^(Math.random()*1e9))>>>0;

	const root=document.createElement("section");
	root.className="sg";
	root.tabIndex=-1;
	root.innerHTML=frameHtml();
	host.append(root);
	const $=(q)=>root.querySelector(q),
	$$=(q)=>[...root.querySelectorAll(q)],
	view=$(".sg-view"),
	stage=createStage($("canvas"),root),
	sound=createSound(),
	lang=()=>(options.lang?.()==="es"?"es":"en"),
		T=(key,vars)=>tr(lang(),key,vars);
	const session=gameSession(options.activeRun,options.onRunSave);
	const rect=(el)=>{
		const a=root.getBoundingClientRect(),b=el?.getBoundingClientRect()||a;
		return{x:b.left-a.left,y:b.top-a.top,w:b.width,h:b.height};
	};
	const model=()=>({
		T,W,lang:lang(),level,title:options.title,save,calm,speedRun,soundOn,mode,run,duel,card,phase,move,removed,
		clock,stars,grand,lights,rounds,activeRun:session.active(level,rounds),figure:(run?.round&&options.renderFigure?.(run.round))||"",
	});
	let soundOn=false,pictures=null;

	/** A short set of questions still finishes all eight pieces. */
	const built=(n)=>Math.round((n*8)/rounds.length);

	function makeScene(name){
		stage.clear();
		scene=createScene(name,{
			stage,W,sound,
			rects:()=>({focus:rect($(".sg-focus")),answers:$$(".sg-a").map(rect)}),
			state:()=>({
				tried:run?.tried,removed,move,active:duel?.active,power:duel?duel.power/duel.full:1,
				count:built(run?.cleared||0),lights,
			}),
		});
		stage.show(scene.draw);
	}
	function persist(){
		if(screen!=="play"||!run||phase==="end")return;
		session.save({level,mode,seed,phase,move,removed,clock,lights,grand,speedRun,run,duel,card});
	}

	/* render() rebuilds a screen and restores focus; paint() refreshes a question. */
	function render(){
		if($(".sg-stop"))shutStop();
		const held=root.contains(document.activeElement)?document.activeElement.dataset.k:null,m=model();
		root.lang=m.lang;
		root.dataset.screen=screen;
		root.className=`sg is-${mode}`;
		root.dataset.mode=mode;
		root.dataset.calm=calm;
		root.setAttribute("aria-label",`${T("games")}: ${options.title}`);
		view.innerHTML={pick:pickHtml,play:playHtml,end:endHtml}[screen](m);
		if(screen==="pick"){
			const resume=resumeMarkup(m.activeRun,m.lang);
			if(resume)view.querySelector(".sg-head")?.insertAdjacentHTML("afterend",resume);
			pictures||=postcards(W);
			$$(".sg-pic").forEach((el,i)=>el.append(pictures[i]));
		}
		bar();
		if(screen==="play")paint();
		if(held)$(`[data-k="${held}"]`)?.focus({preventScroll:true});
	}
	function bar(){
		const m=model(),
		set=(k,on,label)=>{const el=$(`[data-k=${k}]`);el.setAttribute("aria-pressed",on);el.lastElementChild.textContent=T(label)};
		set("sound",soundOn,"sound");
		set("calm",calm,"calm");
		for(const k of["sound","calm"])$(`[data-k=${k}]`).title=T(k);
		const back=$("[data-k=back]");
		back.lastElementChild.textContent=T(screen==="pick"?"leave":"back");
		const inPlay=screen==="play";
		$(".sg-run").hidden=!inPlay;
		if(!inPlay)return;
		$(".sg-n").textContent=T("progress",{n:Math.min(run.pos+1,run.queue.length),t:run.queue.length});
		$(".sg-pips").innerHTML=run.order.map((i,at)=>{
			const r=run.results[i],seen=at<run.cleared;
			return`<i class="${!seen?"":r.misses===0?"is-star":r.back===null?"is-back":"is-done"}"></i>`;
		}).join("");
		$(".sg-clock").hidden=!(speedRun&&mode==="flight");
		$(".sg-clock").textContent=`${m.T("clock")} ${clockText(clock)}`;
	}
	function paint(){
		const m=model();
		const{round,current,tried}=run;
		root.dataset.phase=phase;
		$(".sg-tag").hidden=!current.again;
		$(".sg-tag").textContent=T("returned");
		$(".sg-q h3").innerHTML=mathHtml(say(round,"q",m.lang));
		$(".sg-fig").hidden=!m.figure;
		$(".sg-figin").innerHTML=m.figure;
		const v=$(".sg-figin svg")?.viewBox.baseVal;
		$(".sg-q").classList.toggle("is-tall",v?.width<v?.height*2);
		$$(".sg-a").forEach((el,i)=>{
			el.hidden=current.opts[i]===undefined;
			const shut=tried.includes(i)||removed===i;
			el.classList.toggle("is-shut",shut);
			el.setAttribute("aria-disabled",shut||phase!=="ask");
			el.lastElementChild.innerHTML=`<b aria-hidden="true">${i+1}</b><span>${mathHtml(optionText(round,current.opts[i],m.lang))}</span>${shut ? `<em>${T(removed===i?"removedTag":"triedTag")}</em>` : ""}`;
		});
		if(mode==="duel")$(".sg-moves").innerHTML=movesHtml(m);
		const box=$(".sg-card");
		box.hidden=phase!=="card";
		box.innerHTML=phase==="card"?cardHtml(m):"";
		box.classList.toggle("is-right",Boolean(card?.correct));
		bar();
	}
	const say2=(text)=>{spoken.textContent="";stage.after(60,()=>{spoken.textContent=text})};
	spoken=$(".sg-live");
	const focus=(q)=>$(q)?.focus({preventScroll:true});

	/* Each step changes state first; the scene only acts it out. */
	function start(name){
		order=name===mode&&run?run.order:null;
		mode=name;
		seed=(seed+7919)>>>0;
		run=createRun(rounds,{seed,previous:order||(save.best[level][name]?rounds.map((_,i)=>i):null)});
		duel=mode==="duel"?createDuel(rounds.length):null;
		move="steady";clock=0;lights=0;grand=false;removed=-1;card=null;
		screen="play";phase="ask";
		render();
		makeScene(mode);
		ask();
	}
	function resume(){
		const data=session.active(level,rounds);
		if(!data)return;
		mode=data.mode;run=data.run;duel=data.duel;card=data.card;phase=data.phase;move=data.move;removed=data.removed;clock=data.clock;lights=data.lights;grand=data.grand;speedRun=data.speedRun;seed=data.seed;
		screen="play";render();makeScene(mode);
		if(phase==="ask"){scene.ask();focus(".sg-q")}else focus(".sg-card [data-main]");
	}
	function ask(){
		phase="ask";card=null;removed=-1;
		paint();
		persist();
		scene.ask();
		focus(".sg-q");
	}
	function choose(place){
		if(phase!=="ask"||place===removed)return;
		const{last,current}=run;
		const picked=optionText(run.round,current.opts[place],"en"),
		pickedEs=optionText(run.round,current.opts[place],"es"),
		result=run.answer(place);
		if(!result)return;
		card={...result,last:last&&result.correct&&run.last,picked,pickedEs,place};
		if(duel){
			const out=duel.resolve({...result,last:card.last},move);
			Object.assign(card,{hit:out.from-out.to,back:out.to-out.from,shielded:out.shielded,choose:duel.choose});
			grand||=out.grand;
		}
		if(result.correct&&current.again)lights+=1;
		card.piece=result.correct&&!current.again?run.cleared-1:-1;
		phase="act";
		persist();
		big(false);
		paint();
		const wait=scene.act({...card,place,from:built(card.piece),to:built(card.piece+1)});
		stage.after(wait,()=>{
			phase="card";
			persist();
			paint();
			const lines=$$(".sg-card [data-say]").map((el)=>el.textContent);
			say2(lines.join(" "));
			focus(".sg-card [data-main]");
		});
	}
	function next(){
		if(phase!=="card"||card.choose)return;
		if(!card.correct){phase="ask";card=null;paint();persist();scene.ask();focus(".sg-q");return}
		if(run.next()){move="steady";ask()}else finish();
	}
	function finish(){
		stars=run.stars();
		save=recordRun(save,{level,mode,stars,time:speedRun&&mode==="flight"?clock:0});
		screen="end";phase="end";
		render();
		scene.finale();
		focus(".sg-end h3");
		options.onSave?.(structuredClone(save));
		session.clear();
	}
	function menu(key){
		persist();
		screen="pick";phase="pick";run=null;duel=null;card=null;
		render();
		makeScene("flight");
		focus(key?`[data-k="${key}"]`:".sg-pick h3");
	}
	function back(){
		if($(".sg-stop"))return shutStop();
		if($(".sg-fig.is-big"))return big(false);
		if(screen==="pick")return options.onExit?.();
		if(screen==="end"||(run.pos===0&&!run.tried.length&&phase==="ask"))return menu(mode);
		root.insertAdjacentHTML("beforeend",stopHtml(model()));
		$(".sg-in").inert=true;
		focus("[data-do=keep]");
	}
	function shutStop(){
		$(".sg-stop")?.remove();
		$(".sg-in").inert=false;
		focus("[data-k=back]");
	}
	function big(on){
		const fig=$(".sg-fig");
		fig.classList.toggle("is-big",on);
		$(".sg-figin").tabIndex=on?0:-1;
		const b=$("[data-do=big]");
		b.setAttribute("aria-expanded",on);
		b.setAttribute("aria-label",T(on?"smaller":"bigger"));
	}

	const DO={
		back,next,keep:shutStop,
		mode:(el)=>start(el.dataset.v),
		resume,
		answer:(el)=>choose(Number(el.dataset.v)),
		big:()=>big(!$(".sg-fig").classList.contains("is-big")),
		quit:()=>menu(mode),
		again:()=>start(mode),
		other:()=>menu(mode),
		speed:()=>{speedRun=!speedRun;render()},
		calm:()=>setCalm(!calm),
		sound:()=>{soundOn=!soundOn;sound.set(soundOn).then(()=>sound.play("tap"));bar()},
		move:(el)=>{move=el.dataset.v;sound.play("tap");paint();persist();focus(`[data-k=move-${move}]`);stage.poke(300)},
		pick:(el)=>{duel.pick(el.dataset.v);card.choose=false;sound.play("special");paint();persist();focus(".sg-card [data-main]")},
		use:()=>{
			if(duel.special==="reveal"&&run.hint()<0)return say2(T("noHint"));
			const used=duel.use();
			if(used==="reveal"){removed=run.hint();duel.active=null}
			persist();
			sound.play("special");paint();stage.poke(300);
			say2(used==="reveal"?T("revealHow"):T("ready",{s:T(used)}));
			focus(".sg-q");
		},
	};
	function setCalm(on){
		calm=on;stage.calm=on;root.dataset.calm=on;
		bar();stage.poke(400);
	}
	function onClick(e){
		const el=e.target.closest("[data-do]");
		if(el&&root.contains(el)&&el.getAttribute("aria-disabled")!=="true")DO[el.dataset.do]?.(el);
	}
	function onKey(e){
		if(e.ctrlKey||e.metaKey||e.altKey)return;
		if(e.key==="Escape"){e.preventDefault();e.stopPropagation();back();return}
		if($(".sg-stop")||screen!=="play"||phase!=="ask")return;
		const list=$$(".sg-a").filter((el)=>!el.hidden);
		if(/^[1-4]$/.test(e.key)&&list[e.key-1]){e.preventDefault();choose(e.key-1);return}
		const step=GRID[e.key],here=list.indexOf(e.target);
		if(!step||(here<0&&!e.target.matches(".sg-q, .sg")))return;
		e.preventDefault();
		const cols=list.filter((el)=>Math.abs(el.offsetTop-list[0].offsetTop)<4).length,
		to=here<0?(step[0]<0?cols-1:0):here+step[0]+step[1]*cols;
		if(list[to])list[to].focus({preventScroll:true});
	}
	const aim=(e)=>{
		if(screen!=="play"||phase!=="ask")return;
		const el=e.target.closest?.(".sg-a");
		if(el||e.type==="pointerover")scene.aim(el?Number(el.dataset.v):-1);
	};
	const steer=(e)=>{if(screen==="play"&&e.pointerType==="mouse")scene.steer(e.clientX-root.getBoundingClientRect().left)},
	media=()=>setCalm(quiet.matches);
	root.addEventListener("click",onClick);
	root.addEventListener("keydown",onKey);
	root.addEventListener("focusin",aim);
	root.addEventListener("pointerover",aim);
	root.addEventListener("pointermove",steer);
	quiet.addEventListener("change",media);
	const tick=setInterval(()=>{
		if(screen!=="play"||!speedRun||mode!=="flight"||phase!=="ask"||document.hidden||$(".sg-stop"))return;
		clock+=.5;
		$(".sg-clock").textContent=`${T("clock")} ${clockText(clock)}`;
		if(Number.isInteger(clock)&&clock%5===0)persist();
	},500);

	stage.calm=calm;
	stage.resize();
	render();
	makeScene("flight");

	return{
		setLang:render,
		setLevel(nextLevel,nextRounds){
			persist();
			level=nextLevel;
			rounds=nextRounds;
			screen="pick";phase="pick";run=null;duel=null;card=null;
			render();makeScene("flight");focus(".sg-pick h3");
		},
		destroy(){
		persist();
			clearInterval(tick);
			quiet.removeEventListener("change",media);
			stage.destroy();
			sound.destroy();
			root.remove();
		},
	};
}
export{MODES};
