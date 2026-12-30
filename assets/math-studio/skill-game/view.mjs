/* The HTML for each screen. Pure functions of the game's state. */
import{MODES,SPECIALS}from"./run.mjs";
import{THINGS}from"./worlds.mjs";
import{clockText,esc,mathHtml,pick,say}from"./strings.mjs";

const ICON={
	back:'<path d="M15 5l-7 7 7 7"/>',
	sound:'<path d="M4 9v6h4l5 4V5L8 9z"/><path class="sg-wave" d="M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>',
	calm:'<path d="M3 9c3-4 6 4 9 0s6 4 9 0M3 15c3-4 6 4 9 0s6 4 9 0"/>',
	big:'<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
	steady:'<path d="M12 3v18M5 10l7-7 7 7"/>',
	charge:'<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>',
	shield:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
	double:'<path d="M5 13l7-7 7 7M5 20l7-7 7 7"/>',
	reveal:'<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>',
};
const icon=(name)=>`<svg class="sg-i" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`,
star=(on)=>`<svg class="sg-star${on?" is-on":""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/></svg>`,
starRow=(n)=>[1,2,3].map((i)=>star(i<=n)).join(""),
btn=(act,text,more="",cls="")=>`<button type="button" class="sg-btn ${cls}" data-do="${act}" ${more}>${text}</button>`;

export const optionText=(round,opt,lang)=>(opt?say(round.wrong[opt-1],"t",lang):say(round,"a",lang));
const thing=(m)=>pick(THINGS[m.W.build],m.lang);

export function frameHtml(){
	const tool=(k,extra)=>`<button type="button" class="sg-tool" data-do="${k}" data-k="${k}" ${extra}>${icon(k)}<span></span></button>`;
	return`<canvas aria-hidden="true"></canvas><div class="sg-in"><div class="sg-bar">${tool("back","")}
<div class="sg-run"><span class="sg-pips" aria-hidden="true"></span><span class="sg-n"></span><span class="sg-clock"></span></div>
${tool("sound",'aria-pressed="false"')}${tool("calm",'aria-pressed="false"')}</div><div class="sg-view"></div></div>
<p class="sg-live" role="status" aria-live="polite"></p>`;
}

export function pickHtml(m){
	const{T}=m;
	const cards=MODES.map((mode)=>{
		const n=m.save.best[m.level]?.[mode]||0;
		return`<li><button type="button" class="sg-mode" data-do="mode" data-v="${mode}" data-k="${mode}"><span class="sg-pic"></span>
<strong>${T(mode)}</strong><span>${T(`${mode}How`,{rival:m.W.rival.name,thing:thing(m)})}</span>
<span class="sg-best">${n?starRow(n):""}<span>${n ? T("best",{n}) : T("notYet")}</span></span></button></li>`;
	}).join("");
	const time=m.save.time[m.level];
	return`<div class="sg-pick"><div class="sg-head"><h3 tabindex="-1">${T("games")}</h3><p>${T("same")}</p></div><ul>${cards}</ul>
<p class="sg-foot">${btn("speed", `<i></i>${T("speed")}: ${T(m.speedRun?"on":"off")}`, `data-k="speed" aria-pressed="${m.speedRun}"`, "sg-switch")}${time ? `<span class="sg-chip">${T("bestTime",{n:clockText(time)})}</span>` : ""}</p>
<div class="sg-focus"></div></div>`;
}

export function playHtml(m){
	const answers=[0,1,2,3].map((i)=>`<button type="button" class="sg-a" data-do="answer" data-v="${i}" data-k="a${i}"><span class="sg-plate"></span></button>`).join("");
	return`<div class="sg-play"><div class="sg-q" tabindex="-1" role="group" aria-labelledby="sg-q" data-k="q"><div><p class="sg-tag"></p><h3 id="sg-q"></h3></div>
<div class="sg-fig"><div class="sg-figin"></div><button type="button" class="sg-tool" data-do="big" data-k="big" aria-expanded="false" aria-label="${m.T("bigger")}">${icon("big")}</button></div></div>
<div class="sg-focus"></div>
${m.mode === "duel" ? `<div class="sg-moves" role="group" aria-label="${m.T("move")}"></div>` : ""}
<div class="sg-answers" role="group" aria-label="${m.T("answers")}">${answers}</div><div class="sg-card"></div></div>`;
}

export function movesHtml(m){
	const{T,duel}=m;
	const lock=m.phase!=="ask"||m.run.tried.length?'aria-disabled="true"':"",
	moves=["steady","charge"].map((k)=>`<button type="button" class="sg-move" data-do="move" data-v="${k}" data-k="move-${k}" aria-pressed="${m.move===k}" ${lock}>${icon(k)}<span><b>${T(k)}</b> ${T(`${k}How`)}</span></button>`).join(""),
	s=duel.active||duel.special;
	const special=duel.special&&!duel.active
		?`<button type="button" class="sg-move is-special" data-do="use" data-k="use" ${m.phase!=="ask"?'aria-disabled="true"':""}>${icon(s)}<span><b>${T("use",{s:T(s)})}</b> ${T(`${s}How`)}</span></button>`
		:`<span class="sg-meter">${duel.active ? icon(s) : `<i class="${duel.meter>0?"is-on":""}"></i><i></i>`}<span>${duel.active ? T("ready",{s:T(s)}) : T("meter",{n:duel.meter})}</span></span>`;
	return`<p class="sg-power"><span>${T("power",{rival:m.W.rival.name,n:duel.power,t:duel.full})}</span><i><b style="width:${(duel.power/duel.full)*100}%"></b></i></p>${moves}${special}`;
}

export function cardHtml(m){
	const{T,card,lang}=m;
	const rival=m.W.rival.name,extra=[];
	if(m.duel){
		if(card.correct)extra.push(T("hitLine",{rival,n:card.hit}));
		else if(card.shielded)extra.push(T("shieldLine",{rival}));
		else if(card.back)extra.push(T("backLine",{rival,n:card.back}));
	}else if(m.mode==="build"&&card.correct)extra.push(card.piece>=0?T("piece",{n:card.piece+1,t:m.run.total}):T("light"));
	if(!card.correct&&card.first&&!card.again)extra.push(T("comesBack"));
	const title=card.correct?T("right"):T("notThis",{a:mathHtml(lang==="es"?card.pickedEs:card.picked)});
	const special=card.choose
		?`<div class="sg-specials" role="group" aria-label="${T("pickSpecial")}"><p data-say>${T("pickSpecial")}</p>${SPECIALS.map((s, i) => `<button type="button" class="sg-move" data-do="pick" data-v="${s}" data-k="${s}" ${i?"":"data-main"}>${icon(s)}<span><b>${T(s)}</b> ${T(`${s}How`)}</span></button>`).join("")}</div>`
		:btn("next",card.correct?T(card.last?"finish":"next"):T("retry"),'data-main data-k="next"',"is-main");
	return`<div class="sg-why"><p class="sg-verdict" data-say>${title}</p><p data-say>${mathHtml(say(card,"why",lang))}</p>${extra.length ? `<p class="sg-extra" data-say>${extra.join(" ")}</p>` : ""}</div>${special}`;
}

export function endHtml(m){
	const{T,run,lang}=m;
	const vars={rival:m.W.rival.name,thing:thing(m)},
	title=T({flight:"endFlight",duel:m.grand?"endGrand":"endDuel",build:"endBuild"}[m.mode],vars),
	review=run.review(),
	fixed=run.results.filter((r)=>r.misses&&r.back).length;
	const list=review.map((i)=>{
		const r=m.rounds[i];
		return`<li><p><b>${mathHtml(say(r,"q",lang))}</b></p><p class="sg-key">${mathHtml(say(r,"a",lang))}</p><p>${mathHtml(say(r,"why",lang))}</p></li>`;
	}).join("");
	const facts=[T("firsts",{n:run.firstTry(),t:run.total})];
	if(fixed)facts.push(T("fixed",{n:fixed}));
	if(m.speedRun&&m.mode==="flight")facts.push(T("time",{n:clockText(m.clock)}));
	return`<div class="sg-end"><div class="sg-panel"><p class="sg-stars" role="img" aria-label="${T("stars",{n:m.stars})}">${starRow(m.stars)}</p>
<h3 tabindex="-1" data-k="end">${esc(title)}</h3><p class="sg-facts">${facts.map((f) => `<span>${f}</span>`).join("")}</p>
${review.length ? `<div class="sg-review" tabindex="0" role="region" aria-label="${T("look")}"><h4>${T("look")}</h4><ul>${list}</ul></div>` : ""}
<p class="sg-row">${btn("again",T("again"),'data-k="again"',"is-main")}${btn("other",T("other"),'data-k="other"')}</p></div><div class="sg-focus"></div></div>`;
}

export const stopHtml=({T})=>`<div class="sg-stop" role="dialog" aria-modal="true" aria-labelledby="sg-stop-h"><div class="sg-panel"><h3 id="sg-stop-h">${T("stop")}</h3><p>${T("stopNote")}</p>
<p class="sg-row">${btn("keep",T("keep"),"","is-main")}${btn("quit",T("stopYes"))}</p></div></div>`;
