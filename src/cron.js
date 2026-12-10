// Small, literal five-field UTC cron interpreter. No external services.
const limits = [[0,59],[0,23],[1,31],[1,12],[0,7]];
const names = [null,null,null,["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"],["SUN","MON","TUE","WED","THU","FRI","SAT"]];
const labels = ["Minute","Hour","Day of month","Month","Day of week"];
function parseField(raw,index){
  const [min,max]=limits[index];
  const nameList=names[index];
  const value=s=>{
    const n=/^\d{1,2}$/.test(s)?Number(s):nameList?.includes(s.toUpperCase())?nameList.indexOf(s.toUpperCase())+(index===3?1:0):NaN;
    if(!Number.isInteger(n)||n<min||n>max)throw Error(labels[index]+": invalid value");
    return n;
  };
  const set=new Set();
  for(const item of raw.split(",")){
    const parts=item.split("/");
    if(parts.length>2||!parts[0])throw Error(labels[index]+": invalid syntax");
    const step=parts.length===2&&/^\d{1,2}$/.test(parts[1])?Number(parts[1]):parts.length===1?1:0;
    if(step<1||step>max-min+1)throw Error(labels[index]+": invalid step");
    const base=parts[0];let start,end;
    if(base==="*"){start=min;end=max;}
    else if(base.includes("-")){
      const r=base.split("-");
      if(r.length!==2)throw Error(labels[index]+": invalid range");
      start=value(r[0]);end=value(r[1]);
    }else{
      start=end=value(base);
      if(parts.length===2)throw Error(labels[index]+": use a range or * with a step");
    }
    if(start>end)throw Error(labels[index]+": descending ranges are unsupported");
    for(let n=start;n<=end;n+=step)set.add(index===4&&n===7?0:n);
  }
  return {values:[...set].sort((a,b)=>a-b),wildcard:raw.startsWith("*"),raw};
}
export function parseCron(expression){
  if(typeof expression!=="string"||expression.length>512)throw Error("Expression is too long");
  const parts=expression.trim().split(/\s+/);
  if(parts.length!==5)throw Error("Enter exactly five fields: minute hour day month weekday");
  const fields=parts.map(parseField);
  return {expression:parts.join(" "),fields};
}
export function nextRuns(cron,after=new Date(),count=10){
  const start=after.getTime();
  if(!Number.isFinite(start)||!Number.isInteger(count)||count<1||count>100)throw Error("Invalid start date or count");
  const [minutes,hours,dom,months,dow]=cron.fields;
  const out=[];
  const day=new Date(start);
  day.setUTCHours(0,0,0,0);
  const maxDays=366*50;
  for(let i=0;i<maxDays&&out.length<count;i++,day.setUTCDate(day.getUTCDate()+1)){
    if(!months.values.includes(day.getUTCMonth()+1))continue;
    const a=dom.values.includes(day.getUTCDate()),b=dow.values.includes(day.getUTCDay());
    if(!(dom.wildcard||dow.wildcard?a&&b:a||b))continue;
    for(const h of hours.values){
      for(const m of minutes.values){
        const t=day.getTime()+(h*60+m)*60000;
        if(t>start)out.push(new Date(t));
        if(out.length===count)return out;
      }
    }
  }
  return out;
}
export function describe(cron){
  const [m,h,d,mo,w]=cron.fields;
  const days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const pad=n=>String(n).padStart(2,"0");
  const list=(v,format=String)=>v.map(format).join(", ");
  let time;
  if(m.raw==="*"&&h.raw==="*")time="Every minute";
  else if(h.raw==="*"&&m.values.length===1)time="At minute "+pad(m.values[0])+" of every hour";
  else if(m.values.length===1&&h.values.length<=6)time="At "+h.values.map(v=>pad(v)+":"+pad(m.values[0])).join(", ");
  else time="At minute(s) "+(m.raw==="*"?"every minute":list(m.values))+" during hour(s) "+(h.raw==="*"?"every hour":list(h.values,pad));
  const dom=d.raw==="*"?"": "day of month "+list(d.values);
  const dow=w.raw==="*"?"":list(w.values,v=>days[v]);
  const dates=dom&&dow?dom+(d.wildcard||w.wildcard?" and ":" or ")+dow:dom||dow;
  return time+(dates?" on "+dates:"")+(mo.raw==="*"?"":" in "+list(mo.values,v=>names[3][v-1]))+" (UTC).";
}
