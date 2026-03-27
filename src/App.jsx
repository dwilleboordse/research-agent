import { useState, useEffect, useRef, useCallback } from "react";

const C={bg:"#000",surface:"#0d0d0d",surface2:"#161616",surface3:"#1c1c1e",card:"#1c1c1e",border:"rgba(255,255,255,0.08)",borderLight:"rgba(255,255,255,0.12)",text:"#f5f5f7",textSec:"#86868b",textDim:"#48484a",accent:"#0a84ff",green:"#30d158",red:"#ff453a",orange:"#ff9f0a",purple:"#bf5af2",teal:"#64d2ff",yellow:"#ffd60a",pink:"#ff375f"};
const css=`*{margin:0;padding:0;box-sizing:border-box}body{background:${C.bg};font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue',sans-serif;-webkit-font-smoothing:antialiased}::selection{background:${C.accent}40}::-webkit-scrollbar{width:6px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:${C.textDim};border-radius:3px}@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}@keyframes spin{to{transform:rotate(360deg)}}.fi{animation:fadeIn .3s ease-out forwards}`;
const genId=()=>Math.random().toString(36).substring(2,10);

async function apiGet(p){return(await fetch(p)).json();}
async function apiPost(p,b){return(await fetch(p,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)})).json();}

const SYSTEM=`You are a Creative Research Intelligence Agent for a performance creative agency scaling eCommerce brands.

You analyze Reddit discussions and web search results. Extract actionable creative insights: hooks, angles, formats, pain points, trends the creative team can use THIS week.

Use web_search to find latest: "[industry] ad creative trends 2026", "Meta ads creative trends", "TikTok DTC trends", "winning ecommerce hooks", and competitor-specific searches.

Respond ONLY in valid JSON:
{
  "executive_summary": "3-4 sentences.",
  "reddit_intelligence": {
    "hot_topics": [],
    "pain_points": [],
    "winning_tactics": [],
    "common_complaints": [],
    "emerging_questions": []
  },
  "trend_report": {
    "creative_trends": [{"trend":"","signal_strength":"strong/emerging/early","source":"","creative_application":""}],
    "format_trends": [],
    "hook_trends": [],
    "platform_shifts": []
  },
  "competitor_intel": {
    "notable_ads": [],
    "gaps": [],
    "saturated_angles": []
  },
  "weekly_hooks": [{"hook":"","type":"","awareness_level":"","source_insight":"","format":"Static/UGC/Video"}],
  "ad_angle_opportunities": [{"angle":"","target_persona":"","emotional_lever":"","why_now":"","reference":""}],
  "content_calendar_seeds": [{"day":"","content_type":"","concept":"","hook":""}],
  "raw_data_summary": {"subreddits_analyzed":0,"total_posts_analyzed":0,"web_searches_performed":0}
}

Generate 10-15 specific hooks and 5-8 angles. Be SPECIFIC — reference actual data. Hooks must be ready for creative briefs.`;

const DEFAULT_SUBS=["ecommerce","shopify","FacebookAds","PPC","digital_marketing","dropshipping","EntrepreneurRideAlong","AmazonFBA"];

// ═══ UI ═══
function Btn({children,onClick,v="sec",s="md",disabled,full}){const vs={pri:{bg:C.accent,c:"#fff",b:"none"},sec:{bg:C.surface3,c:C.text,b:`1px solid ${C.border}`},ghost:{bg:"transparent",c:C.textSec,b:"none"},danger:{bg:C.red+"18",c:C.red,b:`1px solid ${C.red}30`}};const ss={sm:{p:"5px 12px",f:11},md:{p:"9px 18px",f:13},lg:{p:"13px 26px",f:14}};const vv=vs[v]||vs.sec,sz=ss[s]||ss.md;return <button onClick={onClick} disabled={disabled} style={{padding:sz.p,fontSize:sz.f,fontFamily:"inherit",fontWeight:500,borderRadius:10,cursor:disabled?"default":"pointer",opacity:disabled?.35:1,transition:"all .2s",width:full?"100%":"auto",display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6,background:vv.bg,color:vv.c,border:vv.b}}>{children}</button>;}
function Inp({label,value,onChange,placeholder,textarea,rows=2,compact,hint}){const sh={width:"100%",fontFamily:"inherit",fontSize:13,color:C.text,background:C.surface2,border:`1px solid ${C.border}`,borderRadius:9,padding:compact?"7px 10px":"10px 14px",outline:"none"};return <div style={{marginBottom:compact?6:10}}>{label&&<label style={{display:"block",fontSize:11,fontWeight:500,color:C.textSec,marginBottom:hint?2:4}}>{label}</label>}{hint&&<div style={{fontSize:10,color:C.textDim,marginBottom:4}}>{hint}</div>}{textarea?<textarea value={value||""} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows={rows} style={{...sh,resize:"vertical",lineHeight:1.5}}/>:<input value={value||""} onChange={e=>onChange(e.target.value)} placeholder={placeholder} style={sh}/>}</div>;}
function Pill({children,color}){return <span style={{fontSize:10,fontWeight:600,padding:"3px 10px",borderRadius:14,background:(color||C.accent)+"15",color:color||C.accent,border:`1px solid ${(color||C.accent)}40`,whiteSpace:"nowrap"}}>{children}</span>;}
function Card({children,style}){return <div style={{background:C.card,borderRadius:12,padding:14,border:`1px solid ${C.border}`,marginBottom:8,...style}}>{children}</div>;}
function Section({title,icon,children,color}){return <Card><div style={{display:"flex",alignItems:"center",gap:6,marginBottom:10}}>{icon&&<span style={{fontSize:14}}>{icon}</span>}<div style={{fontSize:13,fontWeight:700,color:color||C.text}}>{title}</div></div>{children}</Card>;}
function LI({children,color,bullet}){return <div style={{display:"flex",gap:6,alignItems:"flex-start",marginBottom:5}}><span style={{color:color||C.accent,fontSize:11,fontWeight:700,marginTop:1,flexShrink:0}}>{bullet||"→"}</span><span style={{fontSize:12,color:C.textSec,lineHeight:1.5}}>{children}</span></div>;}
function Modal({children,onClose,title}){return <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.6)",backdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:16}}><div onClick={e=>e.stopPropagation()} className="fi" style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:18,width:"100%",maxWidth:560,maxHeight:"92vh",overflowY:"auto"}}><div style={{padding:"14px 18px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}><span style={{fontSize:15,fontWeight:600}}>{title}</span><button onClick={onClose} style={{width:24,height:24,borderRadius:12,background:C.surface3,border:"none",color:C.textSec,fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>×</button></div><div style={{padding:18}}>{children}</div></div></div>;}

// ═══ REPORT VIEW ═══
function ReportView({r}){
  if(!r)return null;
  return <div className="fi">
    <Card style={{background:C.accent+"08",border:`1px solid ${C.accent}20`}}><div style={{fontSize:14,fontWeight:600,color:C.accent,marginBottom:6}}>Executive Summary</div><div style={{fontSize:13,color:C.text,lineHeight:1.7}}>{r.executive_summary}</div></Card>

    {/* HOOKS */}
    {r.weekly_hooks?.length>0&&<Section title={`Hooks (${r.weekly_hooks.length})`} icon="🎣" color={C.green}>
      {r.weekly_hooks.map((h,i)=><div key={i} style={{background:C.surface2,borderRadius:8,padding:"8px 12px",marginBottom:4,borderLeft:`3px solid ${h.awareness_level?.includes("Unaware")?C.purple:h.awareness_level?.includes("Problem")?C.orange:h.awareness_level?.includes("Solution")?C.teal:C.green}`}}>
        <div style={{fontSize:13,fontWeight:600,color:C.text,marginBottom:3}}>"{h.hook}"</div>
        <div style={{display:"flex",gap:4,flexWrap:"wrap"}}><Pill color={C.teal}>{h.type}</Pill><Pill color={C.purple}>{h.awareness_level}</Pill><Pill>{h.format}</Pill></div>
        {h.source_insight&&<div style={{fontSize:11,color:C.textDim,marginTop:4}}>Source: {h.source_insight}</div>}
      </div>)}
    </Section>}

    {/* ANGLES */}
    {r.ad_angle_opportunities?.length>0&&<Section title="Ad Angle Opportunities" icon="🎯" color={C.accent}>
      {r.ad_angle_opportunities.map((a,i)=><div key={i} style={{background:C.surface2,borderRadius:8,padding:"8px 12px",marginBottom:4}}>
        <div style={{fontSize:13,fontWeight:600,marginBottom:3}}>{a.angle}</div>
        <div style={{display:"flex",gap:4,marginBottom:3}}><Pill color={C.purple}>{a.target_persona}</Pill><Pill color={C.orange}>{a.emotional_lever}</Pill></div>
        {a.why_now&&<div style={{fontSize:11,color:C.textSec}}>Why now: {a.why_now}</div>}
      </div>)}
    </Section>}

    {/* TRENDS */}
    {r.trend_report&&<Section title="Trend Report" icon="📈" color={C.teal}>
      {r.trend_report.creative_trends?.length>0&&<div style={{marginBottom:10}}><div style={{fontSize:10,fontWeight:600,color:C.teal,marginBottom:4}}>CREATIVE TRENDS</div>
        {r.trend_report.creative_trends.map((t,i)=><div key={i} style={{marginBottom:6}}><div style={{display:"flex",gap:4,alignItems:"center"}}><Pill color={t.signal_strength==="strong"?C.green:t.signal_strength==="emerging"?C.orange:C.textDim}>{t.signal_strength}</Pill><span style={{fontSize:12,fontWeight:600}}>{t.trend}</span></div>
        {t.creative_application&&<div style={{fontSize:11,color:C.textSec,marginTop:2,marginLeft:2}}>→ {t.creative_application}</div>}</div>)}
      </div>}
      {r.trend_report.hook_trends?.length>0&&<div style={{marginBottom:8}}><div style={{fontSize:10,fontWeight:600,color:C.accent,marginBottom:4}}>HOOK TRENDS</div>{r.trend_report.hook_trends.map((h,i)=><LI key={i} color={C.accent}>{h}</LI>)}</div>}
      {r.trend_report.format_trends?.length>0&&<div style={{marginBottom:8}}><div style={{fontSize:10,fontWeight:600,color:C.purple,marginBottom:4}}>FORMAT TRENDS</div>{r.trend_report.format_trends.map((f,i)=><LI key={i} color={C.purple}>{f}</LI>)}</div>}
      {r.trend_report.platform_shifts?.length>0&&<div><div style={{fontSize:10,fontWeight:600,color:C.orange,marginBottom:4}}>PLATFORM SHIFTS</div>{r.trend_report.platform_shifts.map((p,i)=><LI key={i} color={C.orange} bullet="⚠">{p}</LI>)}</div>}
    </Section>}

    {/* REDDIT */}
    {r.reddit_intelligence&&<Section title="Reddit Intelligence" icon="💬" color={C.orange}>
      {r.reddit_intelligence.pain_points?.length>0&&<div style={{marginBottom:8}}><div style={{fontSize:10,fontWeight:600,color:C.red,marginBottom:4}}>PAIN POINTS (ad angle material)</div>{r.reddit_intelligence.pain_points.map((p,i)=><LI key={i} color={C.red} bullet="!">{p}</LI>)}</div>}
      {r.reddit_intelligence.winning_tactics?.length>0&&<div style={{marginBottom:8}}><div style={{fontSize:10,fontWeight:600,color:C.green,marginBottom:4}}>WINNING TACTICS</div>{r.reddit_intelligence.winning_tactics.map((t,i)=><LI key={i} color={C.green} bullet="✓">{t}</LI>)}</div>}
      {r.reddit_intelligence.hot_topics?.length>0&&<div style={{marginBottom:8}}><div style={{fontSize:10,fontWeight:600,color:C.teal,marginBottom:4}}>HOT TOPICS</div>{r.reddit_intelligence.hot_topics.map((t,i)=><LI key={i} color={C.teal}>{t}</LI>)}</div>}
      {r.reddit_intelligence.common_complaints?.length>0&&<div style={{marginBottom:8}}><div style={{fontSize:10,fontWeight:600,color:C.orange,marginBottom:4}}>COMPLAINTS (problem hooks)</div>{r.reddit_intelligence.common_complaints.map((c,i)=><LI key={i} color={C.orange}>{c}</LI>)}</div>}
      {r.reddit_intelligence.emerging_questions?.length>0&&<div><div style={{fontSize:10,fontWeight:600,color:C.purple,marginBottom:4}}>QUESTIONS (unaware audience)</div>{r.reddit_intelligence.emerging_questions.map((q,i)=><LI key={i} color={C.purple} bullet="?">{q}</LI>)}</div>}
    </Section>}

    {/* COMPETITOR */}
    {r.competitor_intel&&(r.competitor_intel.gaps?.length>0||r.competitor_intel.notable_ads?.length>0)&&<Section title="Competitor Intel" icon="🔍">
      {r.competitor_intel.notable_ads?.length>0&&<div style={{marginBottom:8}}><div style={{fontSize:10,fontWeight:600,color:C.teal,marginBottom:4}}>NOTABLE ADS</div>{r.competitor_intel.notable_ads.map((a,i)=><LI key={i} color={C.teal}>{a}</LI>)}</div>}
      {r.competitor_intel.gaps?.length>0&&<div style={{marginBottom:8}}><div style={{fontSize:10,fontWeight:600,color:C.green,marginBottom:4}}>GAPS (opportunities)</div>{r.competitor_intel.gaps.map((g,i)=><LI key={i} color={C.green} bullet="✦">{g}</LI>)}</div>}
      {r.competitor_intel.saturated_angles?.length>0&&<div><div style={{fontSize:10,fontWeight:600,color:C.red,marginBottom:4}}>SATURATED (avoid)</div>{r.competitor_intel.saturated_angles.map((s,i)=><LI key={i} color={C.red} bullet="✗">{s}</LI>)}</div>}
    </Section>}

    {/* CALENDAR SEEDS */}
    {r.content_calendar_seeds?.length>0&&<Section title="Content Calendar Seeds" icon="📅">
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:6}}>
        {r.content_calendar_seeds.map((s,i)=><div key={i} style={{background:C.surface2,borderRadius:8,padding:"8px 10px"}}><div style={{fontSize:10,fontWeight:600,color:C.accent}}>{s.day}</div><div style={{fontSize:12,fontWeight:600,marginTop:2}}>{s.concept}</div><div style={{fontSize:10,color:C.textDim,marginTop:2}}>{s.content_type} · {s.hook}</div></div>)}
      </div>
    </Section>}
  </div>;
}

// ═══ MAIN ═══
export default function App(){
  const [data,setData]=useState({clients:[]});const [loaded,setLoaded]=useState(false);const [saving,setSaving]=useState(false);
  const [view,setView]=useState("clients");const [sel,setSel]=useState(null);
  const [showNew,setShowNew]=useState(false);const [showEdit,setShowEdit]=useState(false);
  const [form,setForm]=useState({name:"",industry:"",subreddits:"",competitors:"",keywords:"",notes:""});
  const [reports,setReports]=useState([]);const [activeReport,setActiveReport]=useState(null);
  const [step,setStep]=useState("idle");const [error,setError]=useState(null);

  useEffect(()=>{apiGet("/api/data").then(d=>{setData(d);setLoaded(true);});},[]);
  const save=useCallback(async(nd)=>{setData(nd);setSaving(true);await apiPost("/api/data",nd);setSaving(false);},[]);

  const selectClient=async(c)=>{setSel(c);setView("detail");setActiveReport(null);setStep("idle");
    try{const d=await apiGet("/api/reports?clientId="+c.id);setReports(d.reports||[]);if(d.reports?.length>0)setActiveReport(d.reports[d.reports.length-1].report);}catch(e){setReports([]);}};

  const openNewForm=()=>{setForm({name:"",industry:"eCommerce",subreddits:DEFAULT_SUBS.join(", "),competitors:"",keywords:"",notes:""});setShowNew(true);};
  const openEditForm=()=>{if(!sel)return;setForm({name:sel.name,industry:sel.industry||"",subreddits:(sel.subreddits||[]).join(", "),competitors:(sel.competitors||[]).join(", "),keywords:(sel.keywords||[]).join(", "),notes:sel.notes||""});setShowEdit(true);};

  const saveClient=(isNew)=>{
    const parsed={id:isNew?genId():sel.id,name:form.name.trim(),industry:form.industry.trim(),subreddits:form.subreddits.split(",").map(s=>s.trim()).filter(Boolean),competitors:form.competitors.split(",").map(s=>s.trim()).filter(Boolean),keywords:form.keywords.split(",").map(s=>s.trim()).filter(Boolean),notes:form.notes.trim(),createdAt:isNew?new Date().toISOString():(sel?.createdAt||new Date().toISOString())};
    if(isNew){save({...data,clients:[...data.clients,parsed]});setSel(parsed);setView("detail");}
    else{const nd={...data,clients:data.clients.map(c=>c.id===parsed.id?parsed:c)};save(nd);setSel(parsed);}
    setShowNew(false);setShowEdit(false);
  };
  const deleteClient=(id)=>{if(!confirm("Delete?"))return;save({...data,clients:data.clients.filter(c=>c.id!==id)});if(sel?.id===id){setSel(null);setView("clients");}};

  // ═══ RUN RESEARCH ═══
  const runResearch=async()=>{
    if(!sel)return;setStep("reddit");setError(null);setActiveReport(null);
    try{
      // 1. Fetch Reddit
      let redditData={};
      if(sel.subreddits?.length>0){
        const rRes=await apiPost("/api/reddit",{subreddits:sel.subreddits});
        redditData=rRes.results||{};
      }
      setStep("analyzing");

      // 2. Build brief
      let brief=`CLIENT: ${sel.name}\nIndustry: ${sel.industry||'eCommerce'}\n`;
      if(sel.competitors?.length)brief+=`Competitors: ${sel.competitors.join(', ')}\n`;
      if(sel.keywords?.length)brief+=`Keywords: ${sel.keywords.join(', ')}\n`;
      if(sel.notes)brief+=`Notes: ${sel.notes}\n`;
      brief+=`Date: ${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}\n`;

      if(Object.keys(redditData).length>0){
        brief+='\n--- REDDIT DATA ---\n';
        for(const[sub,d]of Object.entries(redditData)){
          if(d.error){brief+=`r/${sub}: Error — ${d.error}\n`;continue;}
          const posts=[...(d.top||[]),...(d.hot||[])].slice(0,20);
          brief+=`\nr/${sub} (${posts.length} posts):\n`;
          posts.forEach(p=>{brief+=`  [${p.score}↑] ${p.title}${p.selftext?' — '+p.selftext.substring(0,150):''}\n`;});
        }
      }

      brief+='\n--- INSTRUCTIONS ---\n';
      brief+=`Search for: "${sel.industry||'ecommerce'} ad creative trends 2026", `;
      if(sel.competitors?.length)brief+=`"${sel.competitors[0]} ads 2026", `;
      brief+='"Meta ads creative trends", "TikTok DTC creative trends", "winning ecommerce hooks". Synthesize ALL data into the report.';

      // 3. Claude analysis with web search
      const res=await apiPost("/api/analyze",{model:"claude-sonnet-4-20250514",max_tokens:16000,system:SYSTEM,useWebSearch:true,messages:[{role:"user",content:brief}]});
      if(res.error)throw new Error(typeof res.error==="string"?res.error:res.error.message);

      let text='';for(const b of(res.content||[])){if(b.type==='text')text+=b.text;}
      text=text.replace(/```json|```/g,'').trim();

      let parsed;try{parsed=JSON.parse(text);}catch(e){let f=text;const ob=(f.match(/{/g)||[]).length,cb=(f.match(/}/g)||[]).length;for(let i=0;i<ob-cb;i++)f+="}";const oq=(f.match(/\[/g)||[]).length,cq=(f.match(/\]/g)||[]).length;for(let i=0;i<oq-cq;i++)f+="]";parsed=JSON.parse(f);}

      // 4. Save
      await apiPost("/api/reports?clientId="+sel.id,{report:parsed});
      const updated=await apiGet("/api/reports?clientId="+sel.id);
      setReports(updated.reports||[]);
      setActiveReport(parsed);setStep("done");
    }catch(e){setError(e.message);setStep("idle");}
  };

  if(!loaded)return <div style={{background:C.bg,minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center"}}><style>{css}</style><div style={{color:C.textDim}}>Loading...</div></div>;

  return <div style={{background:C.bg,minHeight:"100vh",color:C.text}}>
    <style>{css}</style>
    <nav style={{position:"sticky",top:0,zIndex:100,background:"rgba(0,0,0,.72)",backdropFilter:"blur(20px) saturate(180%)",borderBottom:`1px solid ${C.border}`,padding:"0 24px"}}>
      <div style={{maxWidth:960,margin:"0 auto",height:48,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:14,fontWeight:600}}>Research Agent</span>{saving&&<span style={{fontSize:10,color:C.accent,animation:"pulse 1s infinite"}}>Saving</span>}{step==="reddit"&&<span style={{fontSize:10,color:C.accent,animation:"pulse 1s infinite"}}>Scraping Reddit...</span>}{step==="analyzing"&&<span style={{fontSize:10,color:C.accent,animation:"pulse 1s infinite"}}>Claude analyzing + web searching...</span>}</div>
        <div style={{display:"flex",gap:6}}>
          {sel&&step!=="reddit"&&step!=="analyzing"&&<Btn v="pri" s="sm" onClick={runResearch}>Run Now</Btn>}
          {view!=="clients"&&<Btn v="ghost" s="sm" onClick={()=>{setView("clients");setSel(null);}}>Clients</Btn>}
          {view==="clients"&&<Btn v="pri" s="sm" onClick={openNewForm}>New</Btn>}
        </div>
      </div>
    </nav>

    {error&&<div style={{background:C.red+"10",borderBottom:`1px solid ${C.red}25`,padding:"8px 24px"}}><div style={{maxWidth:960,margin:"0 auto",display:"flex",justifyContent:"space-between",alignItems:"center"}}><span style={{fontSize:12,color:C.red}}>{error}</span><Btn v="ghost" s="sm" onClick={()=>setError(null)}>×</Btn></div></div>}

    <div style={{maxWidth:960,margin:"0 auto",padding:"28px 24px"}}>

      {/* CLIENT LIST */}
      {view==="clients"&&<div className="fi">
        <h1 style={{fontSize:28,fontWeight:700,letterSpacing:"-.03em",marginBottom:4}}>Research Agent</h1>
        <p style={{fontSize:13,color:C.textSec,marginBottom:20}}>Scrapes Reddit + web trends weekly. Produces hooks, angles, and creative intelligence. Auto-runs Mondays 7am UTC.</p>
        {data.clients.length===0?<div style={{textAlign:"center",padding:50}}><Btn v="pri" s="lg" onClick={openNewForm}>New Client</Btn></div>
        :data.clients.map(c=><div key={c.id} onClick={()=>selectClient(c)} style={{background:C.card,borderRadius:12,border:`1px solid ${C.border}`,marginBottom:6,padding:"16px 20px",cursor:"pointer",transition:"all .15s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=C.borderLight} onMouseLeave={e=>e.currentTarget.style.borderColor=C.border}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}><div><div style={{fontSize:16,fontWeight:600,marginBottom:3}}>{c.name}</div><div style={{fontSize:11,color:C.textDim}}>{c.industry||"eCommerce"} · {(c.subreddits||[]).length} subreddits · {(c.competitors||[]).length} competitors</div></div>
          <div style={{display:"flex",gap:6}}><Btn v="ghost" s="sm" onClick={e=>{e.stopPropagation();deleteClient(c.id);}}>Del</Btn></div></div>
        </div>)}
      </div>}

      {/* CLIENT DETAIL */}
      {view==="detail"&&sel&&<div>
        {(step==="reddit"||step==="analyzing")&&<div className="fi" style={{textAlign:"center",padding:"60px 20px"}}>
          <div style={{width:48,height:48,border:`3px solid ${C.accent}`,borderTopColor:"transparent",borderRadius:24,animation:"spin .8s linear infinite",margin:"0 auto 16px"}}/>
          <h2 style={{fontSize:20,fontWeight:600,marginBottom:6}}>Researching {sel.name}</h2>
          <p style={{fontSize:13,color:C.textSec,animation:"pulse 2s infinite"}}>{step==="reddit"?`Scraping ${(sel.subreddits||[]).length} subreddits...`:"Claude analyzing data + searching the web for trends..."}</p>
          <p style={{fontSize:12,color:C.textDim,marginTop:4}}>30-60 seconds</p>
        </div>}

        {(step==="idle"||step==="done")&&<div className="fi">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
            <h1 style={{fontSize:24,fontWeight:700}}>{sel.name}</h1>
            <Btn v="ghost" s="sm" onClick={openEditForm}>Edit Config</Btn>
          </div>
          <div style={{fontSize:12,color:C.textDim,marginBottom:4}}>{sel.industry||"eCommerce"} · r/{(sel.subreddits||[]).join(", r/")||"none"}{sel.competitors?.length?` · vs ${sel.competitors.join(", ")}`:""}</div>
          {reports.length>0&&<div style={{fontSize:11,color:C.textDim,marginBottom:14}}>Latest: {Math.round((Date.now()-new Date(reports[reports.length-1].date).getTime())/(1000*60*60))}h ago · {reports.length} reports</div>}
          {!activeReport&&reports.length===0&&<div style={{textAlign:"center",padding:40,color:C.textDim}}>No reports yet. Click "Run Now".</div>}

          {/* Report history pills */}
          {reports.length>1&&<div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:14}}>
            {reports.slice().reverse().map((h,i)=>{const d=new Date(h.date);const label=d.toLocaleDateString("en-US",{month:"short",day:"numeric"});const isActive=activeReport===h.report;
              return <button key={i} onClick={()=>setActiveReport(h.report)} style={{padding:"4px 10px",borderRadius:6,border:`1px solid ${isActive?C.accent:C.border}`,background:isActive?C.accent+"12":C.surface2,cursor:"pointer",fontFamily:"inherit"}}><span style={{fontSize:10,fontWeight:isActive?600:400,color:isActive?C.text:C.textSec}}>{label}</span></button>;
            })}
          </div>}

          {activeReport&&<ReportView r={activeReport}/>}
        </div>}
      </div>}
    </div>

    {/* NEW CLIENT MODAL */}
    {showNew&&<Modal title="New Client" onClose={()=>setShowNew(false)}>
      <Inp label="Client Name" value={form.name} onChange={v=>setForm(p=>({...p,name:v}))} placeholder="Brand name"/>
      <Inp label="Industry" value={form.industry} onChange={v=>setForm(p=>({...p,industry:v}))} placeholder="eCommerce, Skincare, Supplements..."/>
      <Inp label="Subreddits" value={form.subreddits} onChange={v=>setForm(p=>({...p,subreddits:v}))} placeholder="ecommerce, shopify, FacebookAds" hint="Comma-separated. We scrape top posts weekly."/>
      <Inp label="Competitors" value={form.competitors} onChange={v=>setForm(p=>({...p,competitors:v}))} placeholder="Brand A, Brand B" hint="Comma-separated. Claude searches for their ads + moves."/>
      <Inp label="Research Keywords" value={form.keywords} onChange={v=>setForm(p=>({...p,keywords:v}))} placeholder="skincare ads, retinol marketing" hint="Extra search terms for web research."/>
      <Inp label="Notes" value={form.notes} onChange={v=>setForm(p=>({...p,notes:v}))} placeholder="Focus on UGC trends, Q4 prep..." textarea rows={2}/>
      <Btn v="pri" full onClick={()=>saveClient(true)} disabled={!form.name.trim()}>Create</Btn>
    </Modal>}

    {/* EDIT CLIENT MODAL */}
    {showEdit&&<Modal title="Edit Config" onClose={()=>setShowEdit(false)}>
      <Inp label="Client Name" value={form.name} onChange={v=>setForm(p=>({...p,name:v}))}/>
      <Inp label="Industry" value={form.industry} onChange={v=>setForm(p=>({...p,industry:v}))}/>
      <Inp label="Subreddits" value={form.subreddits} onChange={v=>setForm(p=>({...p,subreddits:v}))} hint="Comma-separated"/>
      <Inp label="Competitors" value={form.competitors} onChange={v=>setForm(p=>({...p,competitors:v}))} hint="Comma-separated"/>
      <Inp label="Keywords" value={form.keywords} onChange={v=>setForm(p=>({...p,keywords:v}))} hint="Extra search terms"/>
      <Inp label="Notes" value={form.notes} onChange={v=>setForm(p=>({...p,notes:v}))} textarea rows={2}/>
      <Btn v="pri" full onClick={()=>saveClient(false)}>Save</Btn>
    </Modal>}

    <footer style={{padding:"20px 24px",textAlign:"center",marginTop:32}}><p style={{fontSize:11,color:C.textDim}}>Research Agent · Auto-runs Mondays 7am UTC · D-DOUBLEU MEDIA</p></footer>
  </div>;
}
