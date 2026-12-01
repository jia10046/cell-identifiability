'use strict';
const D=window.ATLAS, root=document.getElementById('main');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=s=>esc(s).replaceAll('_',' '), num=n=>n.toLocaleString('en-US'), dec=(n,d=3)=>n.toFixed(d);
const sampleLink=s=>`<a href="#sample=${encodeURIComponent(s)}">${esc(s)}</a>`;
const kindLabel={samples:'样本',types:'细胞类型',pairs:'细胞对'};
const eLink=(field,name)=>`<a href="#${field}=${encodeURIComponent(name)}">${label(name)}</a>`;
const crumb=tail=>`<div class="crumb"><a href="#samples">3CA</a><span>/</span>Sarcoma<span>/</span><a href="#samples">Osteosarcoma</a>${tail?'<span>/</span>'+esc(tail):''}</div>`;
const stats=items=>`<div class="stats">${items.map(([v,k])=>`<div class="stat"><strong>${v}</strong><small>${k}</small></div>`).join('')}</div>`;
const tbl=(heads,rows)=>`<div class="scroll"><table class="tbl"><thead><tr>${heads.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const download=(file,title)=>`<a class="btn" href="./${file}.csv" download>${title}</a>`;
function overview(field){
 const keys=['samples','types','pairs'], rows=D[field], isS=field==='samples', series=D.samples.slice().sort((a,b)=>a.cells-b.cells);
 const desc=isS?'按 Fig. 3e 综合可识别性由低到高排列；越靠前，样本整体越难区分。':`按“样本内最难”的出现比例降序排列；分母只含可评估的样本。频率相同时，优先展示覆盖样本更多者。`;
 root.innerHTML=crumb('')+`<section class="hero"><div><p class="eyebrow">CANCER CELL ATLAS &nbsp; / &nbsp; COHORT EXPLORER</p><h1>Osteosarcoma</h1><p>骨肉瘤 · Sarcoma 组织组 · Zhou2020 研究</p></div><div class="spark"><div class="bars">${series.map(s=>`<a aria-label="查看 ${esc(s.id)}，${num(s.cells)} 个细胞" title="${esc(s.id)} · ${num(s.cells)} 个细胞" href="#sample=${encodeURIComponent(s.id)}" style="height:${Math.max(6,100*s.cells/series.at(-1).cells)}%"></a>`).join('')}</div><small>每根柱代表一个样本 · 按细胞数递增</small></div></section>`+
 stats([[D.samples.length,'研究样本'],[num(D.cells),'分析细胞'],[D.types.length,'已观察细胞类型'],[D.pairs.length,'已评估细胞对']])+
 `<section class="panel"><div class="top"><h2>队列查询</h2><span class="badge">单研究示例</span></div><nav aria-label="查询维度" class="tabs">${keys.map(k=>`<a class="${k===field?'on':''}" ${k===field?'aria-current="page"':''} href="#${k}">${kindLabel[k]}</a>`).join('')}</nav><p class="note">${desc}</p><div class="actions"><label>搜索${kindLabel[field]} <input id="filter" type="search" placeholder="${isS?'例如 BC10':field==='types'?'例如 Osteoblast':'例如 Fibroblast'}" autocomplete="off"></label>${download(field,'下载数据 CSV')}</div><div id="results"></div><small id="count" aria-live="polite"></small></section>`;
 const filter=document.getElementById('filter'),canon=s=>s.toLowerCase().replaceAll('_',' ').trim();
 function draw(){
  const q=canon(filter.value), filtered=rows.filter(x=>q.split(/\s+/).every(t=>canon(isS?x.id:x.name).includes(t)));
  const result=document.getElementById('results');
  const heads=isS?['难度顺位','样本','细胞数','类型数','综合可识别性','I_gm','κ','σ_min']:[kindLabel[field],'最难 / 可评估样本','最难比例',field==='types'?'I_type 中位数':'H 中位数'];
  result.innerHTML=filtered.length?tbl(heads,filtered.map(x=>isS?[D.samples.indexOf(x)+1,sampleLink(x.id),num(x.cells),x.k,dec(x.score),dec(x.gm,2),dec(x.cond,2),dec(x.minimum,2)]:[eLink(field,x.name),`${x.first} / ${x.n}`,dec(x.first/x.n*100,1)+'%',dec(x.median)])):'<p>没有匹配的记录。请换一个关键词，或清空搜索框。</p>';
  document.getElementById('count').textContent=`显示 ${filtered.length} / ${rows.length} 条`;
 }
 filter.addEventListener('input',draw);draw();
}
function sample(s){
 root.innerHTML=crumb(s.id)+`<p class="eyebrow">SAMPLE PROFILE &nbsp; / &nbsp; ZHOU2020</p><h1 class="title">${esc(s.id)}</h1><p class="lead">骨肉瘤 · ${num(s.cells)} 个分析细胞 · ${s.k} 种细胞类型</p>`+
 stats([[dec(s.score),'综合可识别性 · 低更难'],[dec(s.gm,2),'几何平均 I_gm · 低更难'],[dec(s.cond,2),'条件数 κ · 高更难'],[dec(s.minimum,2),'最小奇异值 σ_min · 低更难']])+
 `<div class="grid plots">${[[s.tsne,'t-SNE 分布','原分析保留的 t-SNE 图，按细胞类型着色。'],[s.heatmap,'细胞对距离','H 越小越难区分；灰色对角线不参与排名。']].map(([img,t,txt])=>`<section class="panel"><div class="top"><h2>${t}</h2><a href="${img}" target="_blank" rel="noopener">打开 PNG</a></div><p class="note">${txt}</p><a href="${img}" target="_blank" rel="noopener"><img src="${img}" alt="${esc(s.id)} ${t}"></a></section>`).join('')}</div>`+
 `<div class="grid"><section class="panel"><h2>细胞类型 · 从难到易</h2>${tbl(['排名','细胞类型','I_type','细胞数'],s.types.map(x=>[x.rank,eLink('types',x.name),dec(x.value),num(x.cells)]))}</section><section class="panel"><h2>细胞对 · 从难到易</h2><p class="note">点击组合可查看其他样本中的同一对细胞。</p>${tbl(['排名','细胞对','H'],s.pairs.slice(0,5).map(x=>[x.rank,eLink('pairs',x.name),dec(x.value)]))}${s.pairs.length>5?`<details><summary>查看其余 ${s.pairs.length-5} 对</summary>${tbl(['排名','细胞对','H'],s.pairs.slice(5).map(x=>[x.rank,eLink('pairs',x.name),dec(x.value)]))}</details>`:''}</section></div><a href="#samples">返回队列查询</a>`;
}
function entity(field,x){
 const type=field==='types', metric=type?'I_type':'H';
 root.innerHTML=crumb(kindLabel[field])+`<p class="eyebrow">${type?'CELL TYPE':'CELL PAIR'} &nbsp; / &nbsp; ACROSS SAMPLES</p><h1 class="title">${label(x.name)}</h1><p class="lead">在本研究内追溯该${kindLabel[field]}的样本证据。缺失不作零分处理。</p>`+
 stats([[x.n+' / '+D.samples.length,'可评估 / 全部样本'],[x.first,'样本内并列或独占最难'],[dec(100*x.first/x.n,1)+'%','最难比例'],[dec(x.median),metric+' 中位数']])+
 `<section class="panel"><h2>支持样本</h2><p class="note">先按样本内难度排名，再按指标值从小到大；点击样本查看图与完整排序。</p>${tbl(['样本','样本内排名',metric,...(type?['该类型细胞数']:[])],x.items.map(i=>[sampleLink(i.id),i.rank,dec(i.value),...(type?[num(i.cells)]:[])]))}</section><a href="#${field}">返回${kindLabel[field]}查询</a>`;
}
function methods(){
 root.innerHTML=crumb('指标说明')+`<section class="panel method"><p class="eyebrow">DATA & METHODS</p><h1>指标与数据说明</h1><p>本版仅覆盖 3CA 内 Sarcoma 组织组、Osteosarcoma 癌种、Zhou2020 研究下的 ${D.samples.length} 个分析样本，不代表全部 3CA。网页只读取预计算结果，不运行模型。</p><ol><li><b>综合可识别性：</b>依照 Fig. 3e，在该图的 ${num(D.reference_n)} 条有效 3CA 记录上分别做 min–max 归一化，然后平均 min–max(σ_min)、min–max(I_gm) 和 1 − min–max(κ)。I_gm 先取 √(Square det)。越低越难。展示的难度顺位仅在这 ${D.samples.length} 个样本内。</li><li><b>类型分数：</b>使用 Fig. 2–3 的归一化类型残差 ‖rₖ‖₂ / ‖bₖ‖₂，输入为每个样本的 BGC_Normalized 模板矩阵；越低越难，不使用旧版原始残差。</li><li><b>细胞对：</b>取 Fisher_Pairwise_Metrics_Normalized 的 Hellinger_Distance（H，不是 H²）；越低越难。只纳入同一样本内可评估的无序细胞对，自身配对不参与。</li><li><b>跨样本频率：</b>分子是该类型或细胞对在样本内排名第一的次数（含并列）；分母是其可评估样本数。低覆盖记录不等于普遍规律。</li><li><b>数据版本：</b>样本指标和排名对齐 Fig. 3e 的输入表。下载表中的 gm_spectrum 是从样本保存的奇异值直接复核的几何平均，仅供核对，不用于排序。</li></ol><div class="btnrow">${download('samples','样本 CSV')}${download('types','类型 CSV')}${download('pairs','细胞对 CSV')}</div></section>`;
}
function route(){
 let key,value;try{[key,value]=location.hash.slice(1).split('=');value=value&&decodeURIComponent(value)}catch{key='invalid'}
 if(!key||key==='main')key='samples';
 const hit=value&&(['types','pairs'].includes(key)?D[key].find(x=>x.name===value):key==='sample'?D.samples.find(s=>s.id===value):null);
 if(hit){key==='sample'?sample(hit):entity(key,hit)}
 else if(!value&&['samples','types','pairs'].includes(key)) overview(key);
 else if(key==='methods') methods();
 else root.innerHTML=crumb('')+'<section class="panel"><h1>未找到这条记录</h1><p>此演示仅收录骨肉瘤队列。</p><a href="#samples">返回样本列表</a></section>';
 document.title=(hit?value:key==='methods'?'指标说明':'Osteosarcoma')+' · Cell Atlas';window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);route();
