const MONTHS = {
  january:0,february:1,march:2,april:3,may:4,june:5,july:6,august:7,september:8,october:9,november:10,december:11,
  'ஜனவரி':0,'பிப்ரவரி':1,'மார்ச்':2,'ஏப்ரல்':3,'மே':4,'ஜூன்':5,'ஜூலை':6,'ஆகஸ்ட்':7,'செப்டம்பர்':8,'அக்டோபர்':9,'நவம்பர்':10,'டிசம்பர்':11,
  'जनवरी':0,'फरवरी':1,'मार्च':2,'अप्रैल':3,'मई':4,'जून':5,'जुलाई':6,'अगस्त':7,'सितंबर':8,'अक्टूबर':9,'नवंबर':10,'दिसंबर':11,
};
const WEEKDAYS = {
  sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6,
  'ஞாயிறு':0,'திங்கள்':1,'செவ்வாய்':2,'புதன்':3,'வியாழன்':4,'வெள்ளி':5,'சனி':6,
  'रविवार':0,'सोमवार':1,'मंगलवार':2,'बुधवार':3,'गुरुवार':4,'शुक्रवार':5,'शनिवार':6,
};
const pad = n => String(n).padStart(2,'0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dayStart = d => new Date(d.getFullYear(),d.getMonth(),d.getDate());
const addDays = (d,n) => { const x=dayStart(d); x.setDate(x.getDate()+n); return x; };
function validDate(y,m,d){ const x=new Date(y,m,d); return x.getFullYear()===y&&x.getMonth()===m&&x.getDate()===d?x:null; }

export function parseBudget(text) {
  const context = /(?:\bbudget\b|\bcost\b|\bspend(?:ing)?\b|\bprice limit\b|பட்ஜெட்|செலவு|விலை|बजट|लागत|खर्च)/iu;
  const amount = '(\\d[\\d,]*(?:\\.\\d+)?)\\s*(k|thousand|lakhs?|lacs?|crores?|cr)?';
  const patterns = [
    new RegExp(`(?:₹|\\$|€|£|\\bINR\\b|\\bUSD\\b|\\bEUR\\b|\\bGBP\\b|\\bRs\\.?\\s*|रु\\.?\\s*)\\s*${amount}`,'iu'),
    new RegExp(`${amount}\\s*(?:INR\\b|USD\\b|EUR\\b|GBP\\b|rupees?|रुपये|रुपया|ரூபாய்)`,'iu'),
  ];
  let match = patterns[0].exec(text) || patterns[1].exec(text);
  let matchedText = match?.[0] ?? '';
  let amountText = match?.[1];
  let unit = match?.[2] ?? '';
  if (!match && context.test(text)) {
    const at = text.search(context);
    const tail = text.slice(at,at+90);
    const m = new RegExp(amount,'iu').exec(tail);
    if(m){ match=m; matchedText=m[0]; amountText=m[1]; unit=m[2]??''; }
  }
  if(!match || !amountText) return {amount:null,currency:null,matchedText:null};
  const after = text.slice((match.index??0)+matchedText.length);
  if(/^\s*(?:users?|visitors?|views?|followers?|downloads?|customers?|students?|employees?|records?|requests?|orders?|items?|pages?|screens?|members?|people)\b/i.test(after)) return {amount:null,currency:null,matchedText:null};
  let value = Number(amountText.replace(/,/g,''));
  const u = String(unit).toLowerCase();
  if(['k','thousand'].includes(u)) value*=1e3;
  if(['lakh','lakhs','lac','lacs'].includes(u)) value*=1e5;
  if(['crore','crores','cr'].includes(u)) value*=1e7;
  if(!Number.isFinite(value)||value<=0) return {amount:null,currency:null,matchedText:null};
  let currency='INR';
  if(/[\$]/.test(matchedText)||/\bUSD\b/i.test(matchedText)) currency='USD';
  if(/[€]/.test(matchedText)||/\bEUR\b/i.test(matchedText)) currency='EUR';
  if(/[£]/.test(matchedText)||/\bGBP\b/i.test(matchedText)) currency='GBP';
  return {amount:value,currency,matchedText};
}

export function parseDeadline(text, referenceDate = new Date()) {
  const today=dayStart(referenceDate);
  const relative=[
    [/\bday after tomorrow\b/i,2],[/\btomorrow\b/i,1],[/\btoday\b/i,0],
    [/நாளை மறுநாள்/u,2],[/நாளை/u,1],[/இன்று/u,0],[/कल/u,1],[/आज/u,0],
  ];
  for(const [re,n] of relative){ const m=re.exec(text); if(m) return {date:iso(addDays(today,n)),matchedText:m[0]}; }
  const wRe=/(?:\b(next|coming|this)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b|(?:(அடுத்த|इस|अगले)\s*)?(ஞாயிறு|திங்கள்|செவ்வாய்|புதன்|வியாழன்|வெள்ளி|சனி|रविवार|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार)/iu;
  const wm=wRe.exec(text);
  if(wm){
    const name=(wm[2]||wm[4]).toLowerCase(); const target=WEEKDAYS[name];
    const modifier=wm[1]||wm[3]||''; let offset=(target-today.getDay()+7)%7;
    if(/^(next|coming|अगले|அடுத்த)$/iu.test(modifier)&&offset===0) offset=7;
    if(/^(next|coming|अगले|அடுத்த)$/iu.test(modifier)&&offset<7) { /* next occurrence */ }
    if(/^this$/i.test(modifier)&&offset===0) offset=0;
    return {date:iso(addDays(today,offset)),matchedText:wm[0]};
  }
  const numeric=/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/.exec(text);
  if(numeric){const d=validDate(+numeric[3],+numeric[2]-1,+numeric[1]);return {date:d?iso(d):null,matchedText:numeric[0]};}
  const monthNames=Object.keys(MONTHS).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  const dm=new RegExp(`(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})(?:\\s+(\\d{4}))?`,'iu');
  const md=new RegExp(`(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?`,'iu');
  const m=dm.exec(text)||md.exec(text);
  if(m){
    const day=+(m[1]&&/^\d/.test(m[1])?m[1]:m[2]);
    const monthName=(m[1]&&/^\d/.test(m[1])?m[2]:m[1]).toLowerCase();
    const yearText=m[3]; let year=yearText?+yearText:today.getFullYear(); let d=validDate(year,MONTHS[monthName],day);
    if(!d) return {date:null,matchedText:m[0]};
    if(!yearText&&d<today){year++;d=validDate(year,MONTHS[monthName],day);}
    return {date:d?iso(d):null,matchedText:m[0]};
  }
  return {date:null,matchedText:null};
}
