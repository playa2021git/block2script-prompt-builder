import {initMotion} from './motion.js?v=v3-lab-2';
import {DEVICES,AI_MODES,findDevice} from './data/devices.js?v=v3-lab-1';
import {STORAGE_KEY as schoolKey,emptyState,sampleState,wateringSampleState,restoreState,makeItem,validate,generatePrompt,inputSignature,composeBehaviorGuide} from './core.js?v=v3-lab-2';
// Only visitors entering from the public portfolio use the portable AI instructions.
const fromPortfolio = new URLSearchParams(location.search).get('via') === 'lab';
const STORAGE_KEY=fromPortfolio ? schoolKey+'-public' : schoolKey;
function portfolioLinks(root){
  if(!fromPortfolio)return;
  for(const link of root.querySelectorAll('a[href^="https://playa2021git.github.io/"]')){
    const url = new URL(link.href);
    if(['/reinvent-device-guide/','/block2script-prompt-builder/','/reinvent-manual/'].includes(url.pathname)){
      url.searchParams.set('via','lab');
      link.href=url.href;
    }
  }
}
portfolioLinks(document);
if(fromPortfolio){
  const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walk.nextNode()){
    const node=walk.currentNode;
    if(!node.parentElement.closest('script,style,textarea,code')&&node.data.includes('Gem')){
      node.data=node.data.replace(/専用Gem|Gem(?!ini)/g,'AI');
    }
  }
  document.querySelector('.brand').href='./?via=lab';
  const link=document.querySelector('.next-links a');
  link.href='https://playa2021git.github.io/tech-education-lab/skills/#code';
  link.textContent='① コードメーカーV3の指示文 ↗';
  document.querySelector('#prompt + .helper').textContent='①でコードメーカーV3の指示文を確認し、AIに設定してから作品の指示文を貼り付けます。生成コードを②で検証してください。';
}

const imagePath=id=>`./assets/devices/${id}.svg`;
const $=id=>document.getElementById(id);
let state=emptyState(),saveTimer,storageAvailable=true;
let activeStep='step1';
const editing={sensors:null,actuators:null};
const motion=initMotion();
try{const saved=localStorage.getItem(STORAGE_KEY);if(saved){const restored=restoreState(saved);if(restored){state=restored;$('save-status').textContent='前回の入力を復元しました';}else $('save-status').textContent='保存内容を読み取れません。新しく入力できます。';}}catch{storageAvailable=false;$('save-status').textContent='このブラウザでは保存できません。再読み込みに注意。';}
const el=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;};
function save(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));storageAvailable=true;$('save-status').textContent='このブラウザに保存しました';}catch{storageAvailable=false;$('save-status').textContent='保存できません。再読み込み前に指示文をコピーしよう。';}},200);}
function changed(){save();updateResult();renderEquipment();renderReadiness();$('action-status').textContent='';$('action-status').classList.remove('success-notice');$('validation').hidden=true;for(const node of document.querySelectorAll('[aria-invalid]'))node.removeAttribute('aria-invalid');motion.sync(state,activeStep);}
function updateResult(){const stale=!!state.prompt&&state.signature!==inputSignature(state);$('result').hidden=!state.prompt&&!state.signature;$('stale').hidden=!stale;$('copy').disabled=stale||!state.prompt.trim();}
function fillChoices(id,group){const select=$(id);select.replaceChildren(el('option',null,'装置を選ぼう'));select.firstChild.value='';for(const [builtIn,label]of [[true,'micro:bit内蔵'],[false,'外付け']]){const optgroup=el('optgroup');optgroup.label=label;for(const d of DEVICES.filter(d=>d.group===group&&d.builtIn===builtIn)){const option=el('option',null,d.name+(d.status==='unverified'?'〈対応要確認〉':''));option.value=d.id;optgroup.append(option);}select.append(optgroup);}}
function deviceImage(d,className=''){
 const img=el('img',className);
 img.src=imagePath(d.id);
 img.alt=d.name+'の'+(d.builtIn?'機能イラスト':'参考画像');
 img.width=280;img.height=190;img.loading='lazy';
 return img;
}
function renderCatalog(key,group){
 const kind=group==='S'?'sensor':'actuator',catalog=$(kind+'-catalog');
 catalog.replaceChildren();
 for(const d of DEVICES.filter(d=>d.group===group)){
  const tile=el('article','device-tile');tile.dataset.deviceId=d.id;
  const button=el('button','device-pick');button.type='button';button.dataset.deviceId=d.id;
  const n=state[key].filter(i=>i.deviceId===d.id).length;
  const builtInLabel=['touch','microphone','speaker'].includes(d.id)?'micro:bit V2内蔵':'micro:bit内蔵';
  button.setAttribute('aria-label',d.name+(d.builtIn&&n?'の選択済み装置を確認':'を追加'));
  button.classList.toggle('selected',n>0);
  button.append(deviceImage(d),el('span','tile-meta',d.builtIn?builtInLabel:'外付け'),
   el('strong','tile-name',d.name),el('span','tile-description',d.description),
   el('span','tile-add',n?(d.builtIn?'✓ 選択済み · 装備を確認':'✓ '+n+'個選択中 · もう1個追加'):'＋ この装置を追加'));
  button.addEventListener('click',()=>addDevice(d.id,key,group,false));
  if(n){const badge=el('span','motion-quantity',String(n));badge.setAttribute('aria-hidden','true');button.append(badge);}
  tile.append(button);
  if(!d.builtIn){
   const notice=d.status==='unverified'?'B2Sで距離を得る手順は未確認':'配線・電源を先生と確認';
   tile.append(el('p','tile-warning',notice));
  }
  const guide=el('a','tile-guide','装置ガイドで詳しく見る ↗');
  guide.href='https://playa2021git.github.io/reinvent-device-guide/'+(fromPortfolio?'?via=lab':'');
  guide.target='_blank';guide.rel='noopener noreferrer';guide.setAttribute('aria-label',d.name+'を装置ガイドで詳しく見る（別タブ）');tile.append(guide);
  if(n){
   const settings=el('a','tile-settings','接続・メモを設定 ↓');
   settings.href='#item-'+state[key].find(i=>i.deviceId===d.id).id;
   settings.addEventListener('click',e=>{e.preventDefault();editDevice(key,state[key].find(i=>i.deviceId===d.id).id);});
   settings.setAttribute('aria-label',d.name+'の接続・メモを設定');
   tile.append(settings);
  }
  catalog.append(tile);
 }
}
function addDevice(deviceId,key,group,focus=true){
 const existing=state[key].find(i=>i.deviceId===deviceId);
 if(findDevice(deviceId).builtIn&&existing){
  const card=[...document.querySelectorAll('.equipment-item')].find(n=>n.dataset.itemId===existing.id);
  if(innerWidth<=900&&!$('equipment').classList.contains('is-open'))$('equipment-toggle').click();
  card.classList.add('equipment-highlight');card.tabIndex=-1;card.focus({preventScroll:true});card.scrollIntoView({block:'nearest'});
  motion.reselected(card);
  card.addEventListener('blur',()=>card.classList.remove('equipment-highlight'),{once:true});
  $('equipment-message').textContent=findDevice(deviceId).name+'は選択済みです。同じ内蔵装置は1つだけ使います。';
  return;
 }
 const origin=motion.source(document.querySelector(`button.device-pick[data-device-id="${deviceId}"] img`));
 const item=makeItem(deviceId,crypto.randomUUID());
 state[key].push(item);editing[key]=item.id;renderList(key,group);changed();announceEquip(deviceId);motion.added(origin,item.id,key);
 const kind=group==='S'?'sensor':'actuator';
 $(kind+'-feedback').textContent=findDevice(deviceId).name+'を追加しました。中央の設定で接続を確認しよう。';
 if(focus)$('item-'+item.id).focus();
 else document.querySelector(`#${kind}-catalog button[data-device-id="${deviceId}"]`).focus();
}
function renderList(key,group){const list=$(key==='sensors'?'sensor-list':'actuator-list');renderCatalog(key,group);list.replaceChildren();$(key==='sensors'?'sensor-count':'actuator-count').textContent=state[key].length+'個';if(!state[key].some(i=>i.id===editing[key]))editing[key]=state[key][0]?.id??null;
 list.hidden=!editing[key];
 state[key].forEach((item,index)=>{const d=findDevice(item.deviceId);const article=el('article','device-item');article.id='item-'+item.id;article.tabIndex=-1;article.hidden=item.id!==editing[key];const top=el('div','device-top');const name=el('div','device-name');name.append(el('span','device-tag',group+(index+1)),document.createTextNode(d.name));const close=el('button','close-editor','閉じる');close.type='button';close.addEventListener('click',()=>{list.hidden=true;document.querySelector(`button.device-pick[data-device-id="${d.id}"]`).focus();});const remove=el('button','remove','削除');remove.type='button';remove.setAttribute('aria-label',`${group}${index+1} ${d.name}を削除`);remove.addEventListener('click',()=>{motion.removing(document.querySelector(`.equipment-item[data-item-id="${item.id}"]`));state[key]=state[key].filter(i=>i.id!==item.id);renderList(key,group);changed();document.querySelector(`#${group==='S'?'sensor':'actuator'}-catalog button[data-device-id="${d.id}"]`).focus();});top.append(deviceImage(d,'selected-thumbnail'),name,close,remove);article.append(top,el('p','device-description',d.description),el('span',d.status==='source'?'badge':'badge warning',d.builtIn?'内蔵・外付け端子なし':d.status==='unverified'?'B2S対応は要確認':'配線・電源を確認'));
 if(d.fields.length){const fields=el('div','connection-fields');for(const f of d.fields){const wrap=el('div'),id=`${item.id}-${f.key}`,label=el('label',null,f.label+(f.required?'（分かれば）':''));label.htmlFor=id;let input;
  if(f.kind==='pin'||f.kind==='choice'){input=el('select');const blank=el('option',null,'選んでください');blank.value='';input.append(blank);for(const value of f.allowed??f.options){const option=el('option',null,value);option.value=value;input.append(option);}}
  else{input=el('input');input.type='text';input.placeholder=f.placeholder??(f.kind==='address'?'例：0x26':'');input.spellcheck=false;}
  input.id=id;input.value=f.kind==='fixed'?f.value:item.connections[f.key]??'';
  if(f.kind==='fixed'){input.readOnly=true;input.setAttribute('aria-label',f.label+'：micro:bit標準I2Cの'+f.value);}
  else{input.addEventListener('input',()=>{item.connections[f.key]=input.value;changed();});}
  wrap.append(label,input);fields.append(wrap);
 }article.append(fields);}
 if(d.id==='speaker')article.append(el('p','device-note','図は音を出す働きのイメージです。接続はmicro:bit V2内蔵スピーカーを使います（外付け端子なし）。'));
 if(d.note)article.append(el('p','device-note',d.note));const memoId=item.id+'-note',memoLabel=el('label','memo-label','この装置のメモ（分かれば）');memoLabel.htmlFor=memoId;const memo=el('input','device-memo');memo.type='text';memo.id=memoId;memo.placeholder=d.memoPlaceholder??'例：この装置で何を調べるか、何を動かすか。';memo.value=item.note;memo.addEventListener('input',()=>{item.note=memo.value;changed();});article.append(memoLabel,memo);list.append(article);
 });
}
function renderAI(){const mode=state.ai.mode;$('ai-fields').hidden=!['image','sound','pose'].includes(mode);$('speech-fields').hidden=mode!=='speech';$('ai-support').textContent=AI_MODES[mode]?.support??'';$('class-count').textContent=(state.ai.classes?state.ai.classes.split(/\r?\n/).filter(c=>c.trim()).length:0)+'クラス';for(const input of document.querySelectorAll('[name=ai-mode]'))input.checked=input.value===mode;}
const guideKeys=['start','action','stop','restart'];
function renderBehaviorGuide(){
 const guide=state.behaviorGuide??{};
 const composed=composeBehaviorGuide(guide);
 const preview=$('behavior-preview'),apply=$('apply-behavior'),warn=$('behavior-guide-warning');
 preview.textContent=composed||'①「いつ始める？」と②「何をする？」を短く書いてみよう。';
 apply.disabled=!composed;
 const missing=[];
 if(!guide.start?.trim())missing.push('①開始条件');
 if(!guide.action?.trim())missing.push('②行う動作');
 const needsStop=state.actuators.some(item=>['pump','servo','vibrator'].includes(item.deviceId));
 const notes=[];
 const started=guideKeys.some(k=>guide[k]?.trim());
 if(started&&missing.length)notes.push('説明文にまとめるには'+missing.join('・')+'を書こう。');
 if(started&&needsStop&&!guide.stop?.trim())notes.push('ポンプ・モーターなどの停止条件と安全対策を考えよう。');
 if(started&&needsStop&&!guide.restart?.trim())notes.push('連続動作を防ぐ再動作条件も確認しよう。');
 warn.hidden=!notes.length;
 warn.textContent=notes.join(' ');
}
function render(){$('advanced-behavior').open=state.promptMode==='precise'||!!state.behavior.trim()||guideKeys.some(k=>state.behaviorGuide?.[k]?.trim());for(const radio of document.querySelectorAll('[name=prompt-mode]'))radio.checked=radio.value===state.promptMode;fillChoices('sensor-choice','S');fillChoices('actuator-choice','A');$('purpose').value=state.purpose;$('behavior').value=state.behavior;for(const key of guideKeys)$('guide-'+key).value=state.behaviorGuide?.[key]??'';renderBehaviorGuide();$('behavior-guide-status').textContent='';$('classes').value=state.ai.classes;$('model-url').value=state.ai.url;$('prompt').value=state.prompt;renderList('sensors','S');renderList('actuators','A');renderAI();updateResult();renderEquipment();renderReadiness();motion.sync(state,activeStep);}
for(const [id,key]of [['purpose','purpose'],['behavior','behavior']])$(id).addEventListener('input',()=>{state[key]=$(id).value;changed();});
for(const key of guideKeys)$('guide-'+key).addEventListener('input',()=>{
 state.behaviorGuide[key]=$('guide-'+key).value;
 save();renderBehaviorGuide();
 $('behavior-guide-status').textContent='入力補助を保存しました。説明文に使う場合は「下の説明文に反映する」を押そう。';
});
$('apply-behavior').addEventListener('click',()=>{
 const draft=composeBehaviorGuide(state.behaviorGuide);
 if(!draft)return;
 if(state.behavior.trim()&&state.behavior!==draft&&!confirm('下の動作説明には別の文章があります。4つの質問でまとめた文章に置き換えますか？'))return;
 state.behavior=draft;$('behavior').value=draft;
 changed();
 $('behavior-guide-status').textContent='動作説明に反映しました。内容を確かめ、必要なら下で書き直そう。';
 $('behavior').focus({preventScroll:true});
 $('behavior').scrollIntoView({block:'nearest',behavior:'instant'});
});
for(const [id,key]of [['classes','classes'],['model-url','url']])$(id).addEventListener('input',()=>{state.ai[key]=$(id).value;renderAI();changed();});
for(const radio of document.querySelectorAll('[name=prompt-mode]'))radio.addEventListener('change',()=>{state.promptMode=radio.value;if(radio.value==='precise')$('advanced-behavior').open=true;changed();});
for(const radio of document.querySelectorAll('[name=ai-mode]'))radio.addEventListener('change',()=>{const origin=motion.source(radio.nextElementSibling.querySelector('img'));state.ai.mode=radio.value;renderAI();changed();if(radio.value!=='none')motion.added(origin,null,'ai');});
for(const [button,select,key,group]of [['add-sensor','sensor-choice','sensors','S'],['add-actuator','actuator-choice','actuators','A']])$(button).addEventListener('click',()=>{const deviceId=$(select).value;if(!deviceId){$(select).focus();$('action-status').textContent='追加する装置を選んでから「追加」を押そう。';return;}addDevice(deviceId,key,group);});
$('sample').addEventListener('click',()=>{if((state.purpose||state.sensors.length||state.actuators.length||state.behavior||state.ai.mode!=='none')&&!confirm('今の入力を既製品「夜間防犯ライト」の設定に置き換えますか？'))return;state=sampleState();editing.sensors='sample-pir';editing.actuators='sample-led';render();goStep('step1',false);changed();$('action-status').textContent='既製品「夜間防犯ライト」を読み込みました。人感センサの端子を、実際の接続に合わせて選ぼう。';$('purpose').focus();motion.sample();});
$('sample-watering').addEventListener('click',()=>{if((state.purpose||state.sensors.length||state.actuators.length||state.behavior||state.ai.mode!=='none')&&!confirm('今の入力をサンプル②「自動観葉植物水やり装置」の設定に置き換えますか？'))return;state=wateringSampleState();editing.sensors='watering-soil';editing.actuators='watering-pump';render();goStep('step1',false);changed();$('action-status').textContent='サンプル②「自動観葉植物水やり装置」を読み込みました。人感P0・土壌水分P1・ポンプP2です。';$('purpose').focus();motion.sample();});
$('reset').addEventListener('click',async()=>{if(!await motion.confirmReset())return;clearTimeout(saveTimer);state=emptyState();render();goStep('step1',false);$('validation').hidden=true;try{localStorage.removeItem(STORAGE_KEY);$('save-status').textContent='保存した入力を消しました';}catch{$('save-status').textContent='保存内容を消せませんでした。ブラウザの設定を確認しよう。';}$('action-status').textContent='入力を消しました。新しいアイデアを書いてみよう。';$('purpose').focus();motion.reset();});
function renderReadiness(){
 const issues=validate(state).errors;
 const stageFor=issue=>{
  const t=issue.target;
  if(t==='purpose')return 'step1';
  if(t==='behavior')return 'step5';
  if(['ai-mode','classes','model-url'].includes(t))return 'step3';
  if(t?.startsWith('item-'))return state.sensors.some(item=>'item-'+item.id===t)?'step2':'step4';
  return 'step5';
 };
 const grouped=new Map();
 for(const issue of issues){
  const step=stageFor(issue);
  if(!grouped.has(step))grouped.set(step,[]);
  grouped.get(step).push(issue);
 }
 document.querySelectorAll('.nav-required').forEach(marker=>{
  const incomplete=grouped.has(marker.dataset.step);
  marker.hidden=!incomplete;
  marker.textContent=incomplete?'要入力':'';
 });
 const progress=$('progress-guide');
 if(issues.length){progress.textContent='入力の確認が必要：'+issues.length+'件（詳細は最後のステップで確認できます）';progress.classList.add('needs-input');}
 else{progress.textContent='✓ 必須の入力はそろいました';progress.classList.remove('needs-input');}
 const preflight=$('preflight'),message=$('preflight-message'),list=$('preflight-list');
 preflight.classList.toggle('ready',issues.length===0);
 message.textContent=issues.length?'入力が必要な項目が'+issues.length+'件あります。下の項目を押すと、その入力場所に戻れます。':'✓ 必須項目がそろいました。「指示文をつくる」に進めます。';
 list.replaceChildren();
 for(const issue of issues){
  const step=stageFor(issue);
  const button=el('button','preflight-link',issue.message);
  button.type='button';
  button.addEventListener('click',()=>{
   const target=issue.target==='ai-mode'?document.querySelector('[name=ai-mode]:checked'):$(issue.target);
   if(target)revealTarget(target);
   else goStep(step);
  });
  list.append(button);
 }
}
function showIssues(result){const container=$('validation');container.replaceChildren();for(const [items,title,warning]of [[result.errors,'入力・接続を確認してから、もう一度つくろう',false],[result.warnings.filter(w=>['missing-model','duplicate','missing-connection','missing-classes'].includes(w.kind)),'入力・登録の確認（未入力でも指示文は作れます）',true],[result.warnings.filter(w=>!['missing-model','duplicate','missing-connection','missing-classes'].includes(w.kind)),'先生・実機での確認（指示文にも入ります）',true]]){if(!items.length)continue;const box=el('div',warning?'issues warning':'issues'),ul=el('ul');box.append(el('p',null,title));for(const issue of items){const li=el('li'),link=el('a',null,issue.message);link.href='#'+issue.target;link.addEventListener('click',e=>{e.preventDefault();const target=issue.target==='ai-mode'?document.querySelector('[name=ai-mode]:checked'):$(issue.target);if(target)revealTarget(target);});li.append(link);ul.append(li);if(!warning){const node=$(issue.target);if(node)node.setAttribute('aria-invalid','true');}}box.append(ul);container.append(box);}container.hidden=!result.errors.length&&!result.warnings.length;}
$('builder').addEventListener('submit',e=>{e.preventDefault();$('action-status').classList.remove('success-notice');if(activeStep!=='step5')return;clearTimeout(saveTimer);const result=validate(state);showIssues(result);motion.validate();if(result.errors.length){$('action-status').textContent=`まだ指示文をつくれません。${result.errors.length}件の入力を確認しよう。`;$('validation').focus();return;}if(state.prompt&&state.signature===inputSignature(state)&&$('prompt').value!==generatePrompt(state,fromPortfolio)&&!confirm('手直しした指示文を、入力からつくり直しますか？'))return;state.prompt=generatePrompt(state,fromPortfolio);state.signature=inputSignature(state);$('prompt').value=state.prompt;updateResult();save();$('action-status').textContent=result.warnings.length?'確認が必要なことを含めて、指示文をつくりました。内容を読んでからコピーしよう。':fromPortfolio?'内容を確認し、AI用の指示文をコピーしよう。':'指示文をつくりました。内容を読んで、専用Gemへコピーしよう。';motion.sync(state,activeStep);motion.generated();playCue($('result'),'result-ready');$('result').scrollIntoView({block:'nearest'});});
$('prompt').addEventListener('input',()=>{$('action-status').classList.remove('success-notice');state.prompt=$('prompt').value;save();updateResult();motion.sync(state,activeStep);$('action-status').textContent='指示文を手直ししています。';});
$('copy').addEventListener('click',async()=>{if(state.signature!==inputSignature(state)||!state.prompt.trim())return;try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(state.prompt);$('action-status').textContent=fromPortfolio?'コピーしました。AIのチャットに貼り付けよう。':'コピーしました！ 専用Gemに貼り付けて送信しよう。';playCue($('action-status'),'success-notice');motion.copied(state.signature);$('copy').textContent='✓ コピーしました';setTimeout(()=>{$('copy').textContent='指示文をコピー';},2200);}catch{motion.failedCopy();$('prompt').focus();$('prompt').select();$('action-status').textContent='自動でコピーできませんでした。指示文を選択しました。Ctrl＋C（スマートフォンは長押し）でコピーしよう。';}});
window.addEventListener('pagehide',()=>{clearTimeout(saveTimer);try{if(state.purpose||state.behavior||state.sensors.length||state.actuators.length||state.prompt||state.ai.mode!=='none')localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}catch{}});
// Workshop navigation and equipment are views of the same v1 state.
function goStep(id,focus=true){
 if(id==='step6')id='step5'; // 旧URLとの互換性
 if(!/^step[1-5]$/.test(id))return;
 const previous=activeStep;activeStep=id;
 $('equipment').classList.remove('is-open');$('equipment-toggle').setAttribute('aria-expanded','false');$('equipment-toggle').textContent='発明セットを開く ↓';
 for(const panel of document.querySelectorAll('#builder > .card'))panel.hidden=panel.id!==id;
 for(const link of document.querySelectorAll('.step-nav nav a')){
  const active=link.hash==='#'+id;link.classList.toggle('active',active);
  if(active)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current');
 }
 const step=Number(id.slice(4));$('previous-step').disabled=step===1;$('next-step').hidden=step===5;
 $('step-progress').textContent=step+' / 5';
 if(focus||location.hash)history.replaceState(null,'','#'+id);
 const panel=$(id);motion.sync(state,id);motion.panel(id,previous,focus);
 if(focus){const heading=panel.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});}
}
function editDevice(key,id){
 editing[key]=id;renderList(key,key==='sensors'?'S':'A');
 goStep(key==='sensors'?'step2':'step4');
 $('equipment').classList.remove('is-open');$('equipment-toggle').setAttribute('aria-expanded','false');
 $('equipment-toggle').textContent='発明セットを開く ↓';
 const article=$('item-'+id);article.focus();
}
function revealTarget(target){
 const article=target.closest('.device-item');
 if(article){const key=state.sensors.some(i=>'item-'+i.id===article.id)?'sensors':'actuators';editDevice(key,article.id.slice(5));return;}
 const panel=target.closest('#builder > .card');if(panel)goStep(panel.id,false);
 target.scrollIntoView({block:'center'});target.focus();
}
function removeEquipment(key,id){
 motion.removing([...document.querySelectorAll('.equipment-item')].find(n=>n.dataset.itemId===id));
 const item=state[key].find(i=>i.id===id);state[key]=state[key].filter(i=>i.id!==id);
 renderList(key,key==='sensors'?'S':'A');changed();
 $('equipment-message').textContent=findDevice(item.deviceId).name+'を外しました。';
 const next=document.querySelector('#equipped-'+key+' button')??$('review-settings');next.focus({preventScroll:true});
}
function renderEquipment(){
 const result=validate(state);
 $('purpose-summary').textContent=state.purpose||'まだ決まっていません';
 $('behavior-summary').textContent=state.behavior||'AIにおまかせ（詳細指定は任意）';
 $('equipment-count').textContent=(state.sensors.length+state.actuators.length)+'個';
 const overview=$('equipment-overview');overview.replaceChildren();
 for(const [key,label] of [['sensors','S'],['actuators','A']]){
  const row=el('div','overview-row'),text=state[key].map(item=>{
   const d=findDevice(item.deviceId),pins=d.fields.filter(f=>f.kind==='pin'||f.kind==='fixed').map(f=>f.kind==='fixed'?f.value:item.connections[f.key]||'未設定');
   return d.name+'（'+(d.builtIn?'内蔵':pins.join('・'))+'）';
  }).join(' / ')||'未選択';
  row.append(el('b',null,label),el('span',null,text));row.title=text;overview.append(row);
 }
 const aiOverview=el('div','overview-row');
 const aiText=state.ai.mode==='none'?'使わない':state.ai.mode==='speech'?AI_MODES.speech.name+'（Class名・TMモデル不要）':AI_MODES[state.ai.mode].name+' · '+JSON.stringify(state.ai.classes.split(/\r?\n/));
 aiOverview.append(el('b',null,'AI'),el('span',null,aiText));aiOverview.title=aiText;overview.append(aiOverview);

 for(const [key,group] of [['sensors','S'],['actuators','A']]){
  const list=$('equipped-'+key);list.replaceChildren();
  if(!state[key].length)list.append(el('p','equipment-empty',group==='S'?'調べたいことから、道具を選ぼう。':'光・音・動き。何で伝える？'));
  state[key].forEach((item,index)=>{
   const d=findDevice(item.deviceId),target='item-'+item.id;
   const forItem=e=>e.target===target||e.relatedTargets?.includes(target);
   const errors=result.errors.filter(forItem),warnings=result.warnings.filter(forItem);
   const card=el('article','equipment-item');card.dataset.itemId=item.id;card.dataset.deviceId=d.id;
   const top=el('div','equipment-item-top'),info=el('div');
   info.append(el('b',null,group+(index+1)+' '+d.name),el('small',null,d.builtIn?'micro:bit内蔵':'外付け · '+d.connection));
   top.append(deviceImage(d,'equipment-thumbnail'),info);card.append(top);
   const pins=d.fields.filter(f=>f.kind==='pin'||f.kind==='fixed');
   const connection=d.builtIn?'内蔵 · 外付け端子なし':pins.map(f=>f.label+'：'+(f.kind==='fixed'?f.value:item.connections[f.key]||'未設定')).join(' / ');
   card.append(el('p','equipment-connection',connection));
   const conflicts=errors.filter(e=>['pin-conflict','address-conflict'].includes(e.kind)),inputs=errors.filter(e=>!['pin-conflict','address-conflict'].includes(e.kind));
   const conflictLabel=conflicts.some(e=>e.kind==='pin-conflict')?'端子が競合':'I2Cアドレスが競合';
   const pending=warnings.filter(e=>e.kind==='missing-connection'),duplicates=warnings.filter(e=>e.kind==='duplicate'),support=warnings.filter(e=>e.kind==='support'),wiring=warnings.filter(e=>e.kind==='wiring');
   const status=conflicts.length?'⚠ '+conflictLabel+' · 入力を確認':inputs.length?'✎ 入力が必要':pending.length?'✎ 実機接続は未確認':duplicates.length?'⚠ 内蔵装置が重複':'✓ 設定完了（入力済み）';
   card.append(el('span',errors.length||duplicates.length||pending.length?'equipment-status incomplete':'equipment-status complete',status));
   for(const [issues,title,kind] of [[conflicts,conflictLabel+'しています。編集して接続を確認してください。','input'],[inputs,'入力が必要です。編集して設定してください。','input'],[pending,'接続未確認（Gemに確認してもらう）','wiring'],[duplicates,'同じ内蔵装置が重複しています。不要な登録を外してください。','duplicate'],[support,'B2S対応要確認 · 先生・実機で確認','support'],[wiring,'配線・電源 · 先生・実機で確認','wiring']]){
    if(!issues.length)continue;
    const details=el('details','equipment-issues '+kind);details.dataset.kind=kind;details.open=['input','duplicate'].includes(kind);
    details.append(el('summary',null,title));const ul=el('ul');for(const issue of issues)ul.append(el('li',null,issue.message));details.append(ul);card.append(details);
   }
   const actions=el('div','equipment-actions'),edit=el('button',null,'編集'),remove=el('button',null,'外す');
   edit.type=remove.type='button';edit.setAttribute('aria-label',group+(index+1)+' '+d.name+'を編集');remove.setAttribute('aria-label',group+(index+1)+' '+d.name+'を外す');
   edit.addEventListener('click',()=>editDevice(key,item.id));remove.addEventListener('click',()=>removeEquipment(key,item.id));
   actions.append(edit,remove);card.append(actions);list.append(card);
  });
 }
 const ai=$('equipped-ai');ai.replaceChildren();
 if(state.ai.mode==='none')ai.append(el('p','equipment-empty','AIは使わない'));
 else{
  const card=el('article','equipment-item ai-equipment-item'),top=el('div','equipment-item-top');
  if(state.ai.mode==='speech')top.append(el('span','speech-equipment-icon','🎙️'));
  else{const img=el('img','equipment-thumbnail');img.src='./assets/devices/ai-'+state.ai.mode+'.webp';img.alt='';top.append(img);}
  top.append(el('b',null,AI_MODES[state.ai.mode].name));card.append(top);
  const aiErrors=result.errors.filter(e=>['ai-mode','classes','model-url'].includes(e.target));
  if(state.ai.mode==='speech'){
    card.append(el('p','equipment-note','Speech2Scratch：音声を文字データに変換。Class名とTMモデルは不要です。'));
    card.append(el('span','equipment-status complete','✓ 音声文字変換を選択済み'));
  }else{
    card.append(el('p','equipment-classes',state.ai.classes?JSON.stringify(state.ai.classes.split(/\r?\n/)):'Class名は未設定'));
    card.append(el('span',aiErrors.length||!state.ai.url||!state.ai.classes.trim()?'equipment-status incomplete':'equipment-status complete',aiErrors.length?'✎ 入力が必要（Class・URL）':!state.ai.classes.trim()?'✎ Class名未入力（必要なら確認）':!state.ai.url?'✎ モデルURL未入力（必要なら確認）':'✓ 設定完了（入力済み）'));
    if(state.ai.mode==='pose')card.append(el('p','equipment-note','B2S対応要確認 · ポーズ認識の連携は未確認'));
    if(aiErrors.length)for(const issue of aiErrors)card.append(el('p','equipment-input-help',issue.message));
    if(!state.ai.url)card.append(el('p','equipment-note','認識に必要な場合は実際のモデルURLを確認してください。未入力でも指示文は作れます。'));
  }
  const actions=el('div','equipment-actions ai-actions'),edit=el('button','ai-edit','編集'),remove=el('button',null,'外す');
  edit.type=remove.type='button';edit.setAttribute('aria-label','AIの設定を編集');remove.setAttribute('aria-label','AIを外す');
  edit.addEventListener('click',()=>goStep('step3'));
  remove.addEventListener('click',()=>{motion.removing(document.querySelector('.ai-equipment-item'));state.ai.mode='none';renderAI();changed();$('equipment-message').textContent='AIを発明セットから外しました。';$('review-settings').focus({preventScroll:true});});
  actions.append(edit,remove);card.append(actions);ai.append(card);
 }
 $('review-settings').textContent=result.errors.length?'⚠ 入力確認 '+result.errors.length+'件 · 最終チェックへ':'✓ 指示文を生成可能 · 最終チェックへ';
}
function announceEquip(deviceId){
 $('equipment-message').textContent=findDevice(deviceId).name+'を発明セットに追加しました。';
}
function playCue(node,className){
 if(!node)return;
 node.classList.remove(className);void node.offsetWidth;node.classList.add(className);
}
for(const link of document.querySelectorAll('.step-nav nav a'))link.addEventListener('click',e=>{e.preventDefault();goStep(link.hash.slice(1));});
$('previous-step').addEventListener('click',()=>goStep('step'+(Number(activeStep.slice(4))-1)));
$('next-step').addEventListener('click',()=>goStep('step'+(Number(activeStep.slice(4))+1)));
$('equipment-toggle').addEventListener('click',()=>{const open=$('equipment').classList.toggle('is-open');$('equipment-toggle').setAttribute('aria-expanded',String(open));$('equipment-toggle').textContent=open?'発明セットを閉じる ↑':'発明セットを開く ↓';});
$('review-settings').addEventListener('click',()=>{goStep('step5');showIssues(validate(state));});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();goStep('step1');$('purpose').focus();});
window.addEventListener('hashchange',()=>goStep(location.hash.slice(1)));
render();goStep(/^#step[1-6]$/.test(location.hash)?location.hash.slice(1):'step1',false);

// Import catalogue IDs only. Never replace a student's draft or infer wiring.
function offerDevices(){
 const fromGuide=new URLSearchParams(location.search).get('devices');
 if(!fromGuide)return;
 const ids=[...new Set(fromGuide.split(','))];
 if(ids.length>3)return;
 const modes=['ai-image','ai-sound','ai-pose'];
 const devices=ids.map(findDevice).filter(Boolean);
 const ai=ids.filter(id=>modes.includes(id)).map(id=>id.slice(3));
 if(devices.length+ai.length!==ids.length)return;
 const box=el('div','guide-import');
 const label=el('p',null,'ガイドで選んだ部品　'+devices.map(d=>d.name).concat(ai.map(mode=>AI_MODES[mode].name)).join('・'));
 box.append(label,el('p',null,'今の入力を残して、未選択の部品を追加できます。端子と動作条件は実物に合わせて入力してください。'));
 const addAI=ai.length===1&&state.ai.mode==='none';
 if(ai.length>1||ai.length===1&&!addAI&&state.ai.mode!==ai[0])box.append(el('p',null,'AIは1種類です。今の設定を保ちます。ステップ3で確認しよう。'));
 const add=el('button','button primary','選んだ部品を追加');
 add.type='button';
 add.addEventListener('click',()=>{
  for(const d of devices){
   const list=d.group==='S'?state.sensors:state.actuators;
   if(!list.some(i=>i.deviceId===d.id))list.push(makeItem(d.id,crypto.randomUUID()));
  }
  if(addAI&&state.ai.mode==='none')state.ai.mode=ai[0];
  render();changed();
  label.textContent='発明セットを確認しよう。すでにある部品はそのまま残しました。';
  add.remove();
  $('purpose').focus();
 });
 box.append(add);
 $('step1').querySelector('label[for=purpose]').before(box);
}
offerDevices();
