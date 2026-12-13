import { randomUUID } from 'node:crypto';
import { parseBudget, parseDeadline } from './parsers.mjs';

export const CATEGORY_ORDER = ['project_goal','deliverables','features','constraints','budget','dates','responsibilities','success_criteria','audience','brand_style'];
const LABELS = {
  en:{project_goal:'Project goal',deliverables:'Deliverables',features:'Features',constraints:'Constraints',budget:'Budget',dates:'Timeline',responsibilities:'Responsibilities',success_criteria:'Success criteria',audience:'Target audience',brand_style:'Brand and style'},
  ta:{project_goal:'திட்டத்தின் நோக்கம்',deliverables:'வழங்க வேண்டியவை',features:'அம்சங்கள்',constraints:'கட்டுப்பாடுகள்',budget:'பட்ஜெட்',dates:'காலக்கெடு',responsibilities:'பொறுப்புகள்',success_criteria:'வெற்றிக்கான அளவுகோல்கள்',audience:'இலக்கு பயனர்கள்',brand_style:'பிராண்ட் மற்றும் வடிவமைப்பு'},
  hi:{project_goal:'परियोजना का लक्ष्य',deliverables:'डिलिवरेबल्स',features:'फ़ीचर्स',constraints:'सीमाएँ',budget:'बजट',dates:'समय-सीमा',responsibilities:'ज़िम्मेदारियाँ',success_criteria:'सफलता के मानदंड',audience:'लक्षित उपयोगकर्ता',brand_style:'ब्रांड और शैली'}
};
const WORDS = {
  project_goal:[/\b(?:website|web site|web app|application|app|platform|system|portal|dashboard|build|create|develop)\b/giu,/இணையதளம்|வலைத்தளம்|செயலி|பயன்பாடு|அமைப்பு|உருவாக்க/gu,/वेबसाइट|वेब ऐप|ऐप|एप्लिकेशन|सिस्टम|बनाना|विकसित/gu],
  deliverables:[/\b(?:pages?|screens?|forms?|reports?|documents?|wireframes?|prototypes?|logos?|icons?)\b/giu,/பக்கங்கள்|திரைகள்|படிவங்கள்|அறிக்கைகள்|ஆவணங்கள்|லோகோ/gu,/पेज|स्क्रीन|फ़ॉर्म|रिपोर्ट|दस्तावेज़|लोगो/gu],
  features:[/\b(?:login|log in|sign ?up|registration|authentication|search(?:es)?|filter(?:s)?|payments?|checkout|cart|notifications?|chat|booking|tracking|upload|download|comments?|reviews?|admin panel|dashboard|wishlist|maps?)\b/giu,/உள்நுழைவு|பதிவு|கட்டணம்|பணம் செலுத்த|தேடல்|வடிகட்டி|அறிவிப்பு|அரட்டை|முன்பதிவு|கண்காணிப்பு|கூடை/gu,/लॉगिन|साइन इन|रजिस्ट्रेशन|पंजीकरण|भुगतान|खोज|फ़िल्टर|सूचना|चैट|बुकिंग|ट्रैकिंग|कार्ट/gu],
  constraints:[/\b(?:must use|must not use|cannot use|can't use|only|responsive|mobile|desktop|React|Next\.?js|Vue|WordPress|Shopify|Flutter|Android|iOS|secure|privacy)\b/giu,/மட்டும்|கட்டாயம்|பயன்படுத்த வேண்டும்|மொபைல்|கணினி|பாதுகாப்பு/gu,/केवल|अनिवार्य|उपयोग करना होगा|मोबाइल|कंप्यूटर|सुरक्षा/gu],
  responsibilities:[/\b(?:client will|developer will|designer will|team will|we will|I will|provided by|supplied by|hosting|domain)\b/giu,/பொறுப்பு|வழங்க வேண்டும்|செய்வார்கள்|பராமரிப்பு/gu,/ज़िम्मेदारी|प्रदान करेगा|करेंगे|रखरखाव/gu],
  success_criteria:[/\b(?:success criteria|definition of done|acceptance criteria|must pass|completed when|measured by|test passes)\b/giu,/வெற்றிக்கான அளவுகோல்|முடிந்ததாக கருத|சோதனை|ஏற்றுக்கொள்ளும் நிபந்தனை/gu,/सफलता के मानदंड|पूरा माना जाएगा|परीक्षण|स्वीकृति मानदंड/gu],
  audience:[/\b(?:students?|teachers?|patients?|customers?|users?|employees?|shoppers?|visitors?|admins?)\b/giu,/மாணவர்கள்|ஆசிரியர்கள்|வாடிக்கையாளர்கள்|பயனர்கள்|நோயாளிகள்/gu,/छात्र|शिक्षक|ग्राहक|उपयोगकर्ता|मरीज़|कर्मचारी/gu],
  brand_style:[/\b(?:modern|minimal(?:ist)?|professional|colourful|colorful|dark theme|light theme|brand colours?|brand colors?|typography|fonts?|visual style|clean|simple|premium)\b/giu,/நவீன|எளிமையான|தொழில்முறை|வண்ணம்|இருண்ட தோற்றம்|ஒளி தோற்றம்/gu,/आधुनिक|सरल|पेशेवर|रंग|डार्क थीम|लाइट थीम/gu]
};
const CATEGORY_QUESTION = {
  en:{project_goal:'What is the main outcome this project should achieve?',deliverables:'Which exact pages, screens or files must be delivered?',features:'Which features are essential for the first version?',constraints:'Are there required technologies, platforms or limitations?',budget:'What budget range should the project stay within?',dates:'What is the target launch date or deadline?',responsibilities:'Who will provide content, assets, hosting and approvals?',success_criteria:'How will you decide that the project is complete and successful?',audience:'Who will use this product most often?',brand_style:'Do you have brand guidelines, colours or reference designs?'} ,
  ta:{project_goal:'இந்தத் திட்டம் எதைச் சாதிக்க வேண்டும்?',deliverables:'எந்தப் பக்கங்கள், திரைகள் அல்லது கோப்புகள் வழங்கப்பட வேண்டும்?',features:'முதல் பதிப்பில் கட்டாயமாக இருக்க வேண்டிய அம்சங்கள் எவை?',constraints:'குறிப்பிட்ட தொழில்நுட்பம், தளம் அல்லது கட்டுப்பாடுகள் உள்ளனவா?',budget:'திட்டத்திற்கான பட்ஜெட் வரம்பு என்ன?',dates:'திட்டத்தை வெளியிட வேண்டிய தேதி அல்லது காலக்கெடு என்ன?',responsibilities:'உள்ளடக்கம், படங்கள், ஹோஸ்டிங் மற்றும் ஒப்புதல்களை யார் வழங்குவார்கள்?',success_criteria:'திட்டம் முடிந்தது மற்றும் வெற்றிகரமானது என்பதை எவ்வாறு தீர்மானிப்பீர்கள்?',audience:'இந்தத் தயாரிப்பை அதிகம் பயன்படுத்துபவர்கள் யார்?',brand_style:'பிராண்ட் வழிகாட்டி, நிறங்கள் அல்லது மாதிரி வடிவமைப்புகள் உள்ளனவா?'} ,
  hi:{project_goal:'इस परियोजना से मुख्य रूप से क्या परिणाम चाहिए?',deliverables:'कौन से पेज, स्क्रीन या फ़ाइलें देनी होंगी?',features:'पहले संस्करण में कौन-सी सुविधाएँ आवश्यक हैं?',constraints:'क्या कोई अनिवार्य तकनीक, प्लेटफ़ॉर्म या सीमाएँ हैं?',budget:'इस परियोजना का बजट कितना होना चाहिए?',dates:'लॉन्च की लक्षित तारीख या समय-सीमा क्या है?',responsibilities:'कंटेंट, एसेट, होस्टिंग और अनुमोदन कौन देगा?',success_criteria:'आप कैसे तय करेंगे कि परियोजना पूरी और सफल है?',audience:'इस उत्पाद का मुख्य उपयोग कौन करेगा?',brand_style:'क्या आपके पास ब्रांड गाइडलाइन, रंग या संदर्भ डिज़ाइन हैं?'}
};
const TBC={en:'To be confirmed',ta:'உறுதிப்படுத்தப்பட வேண்டும்',hi:'पुष्टि की जानी है'};
const EXCLUDE_EN=/\b(?:do not|don't|exclude|excluding|omit|skip|avoid|remove|without|no|not include|not needed|not required|not wanted|shouldn't|must not|cannot|can't)\b/i;
const EXCLUDE_TA=/வேண்டாம்|தேவையில்லை|அவசியமில்லை|சேர்க்க வேண்டாம்|இருக்க வேண்டாம்/u;
const EXCLUDE_HI=/नहीं चाहिए|ज़रूरत नहीं|आवश्यक नहीं|शामिल न करें|मत जोड़ें/u;
const UNCERTAIN=/\b(?:maybe|might|possibly|perhaps|optional|if possible|not sure|would be nice)\b|இருக்கலாம்|விரும்பினால்|சாத்தியமானால்|தெரியவில்லை|शायद|संभवतः|वैकल्पिक|हो सकता है|पक्का नहीं/iu;
const VAGUE=/\b(?:modern|simple|soon|quickly|fast|secure|scalable|robust|professional|responsive|user-friendly|easy to use|a few|some|asap|attractive|premium)\b|நவீன|எளிமையான|விரைவாக|பாதுகாப்பான|தொழில்முறை|அழகான|आधुनिक|सरल|जल्दी|सुरक्षित|पेशेवर|आकर्षक/iu;
const splitClauses=text=>text.split(/[,;.!?\n]+|\b(?:but|however|except|ஆனால்|அல்லது|लेकिन|परंतु)\b/iu).map(s=>s.trim()).filter(Boolean);
function detect(text){
  const items=[];const found=new Set();const used=new Set();
  for(const clause of splitClauses(text)){
    for(const category of CATEGORY_ORDER){
      const regexes=WORDS[category]??[];
      for(const re of regexes){
        re.lastIndex=0;let m;
        while((m=re.exec(clause))){
          const term=m[0];const key=`${category}:${term.toLocaleLowerCase()}`;if(used.has(key))continue;used.add(key);found.add(category);
          const negated=EXCLUDE_EN.test(clause)||EXCLUDE_TA.test(clause)||EXCLUDE_HI.test(clause);
          const uncertain=UNCERTAIN.test(clause)||VAGUE.test(term);
          const label=negated?'Rejected':uncertain?'Unclear':'Confirmed';
          const at=text.indexOf(term);
          items.push({id:`${category}-${at}-${items.length}`,category,label,value:label==='Confirmed'?(category==='features'?term:clause):null,quote:term,note:label==='Rejected'?'Explicitly excluded in the description.':label==='Unclear'?'This requirement needs clarification.':null,charStart:at,charEnd:at+term.length});
          if(!re.global)break;
        }
      }
    }
  }
  const matchesBudget=parseBudget(text);const matchesDate=parseDeadline(text);
  if(matchesBudget.amount!==null){found.add('budget');const term=matchesBudget.matchedText;const at=text.indexOf(term);items.push({id:`budget-${at}`,category:'budget',label:'Confirmed',value:term,quote:term,note:null,charStart:at,charEnd:at+term.length});}
  if(matchesDate.date){found.add('dates');const term=matchesDate.matchedText;const at=text.indexOf(term);items.push({id:`dates-${at}`,category:'dates',label:'Confirmed',value:term,quote:term,note:null,charStart:at,charEnd:at+term.length});}
  for(const category of CATEGORY_ORDER){if(!found.has(category))items.push({id:`${category}-missing`,category,label:'Missing',value:null,quote:null,note:`No ${LABELS.en[category].toLowerCase()} information was identified.`,charStart:null,charEnd:null});}
  return {items,budget:matchesBudget,deadline:matchesDate};
}
function formatBudget(parsed){if(parsed.amount===null)return null;const symbols={INR:'₹',USD:'$',EUR:'€',GBP:'£'};return `${symbols[parsed.currency]??parsed.currency}${parsed.amount.toLocaleString('en-IN')}`;}
export function analyseProject({text,language='en',answers={},rejectedFeatureIds=[]}){
  const originalText=String(text??'').trim();const lang=['en','ta','hi'].includes(language)?language:'en';
  const {items:detected,budget,deadline}=detect(originalText);
  const rejected=new Set(rejectedFeatureIds);const items=detected.map(i=>rejected.has(i.id)?{...i,label:'Rejected',value:null,note:'Marked as rejected by the user.'}:i);
  const questions=[];
  for(const category of CATEGORY_ORDER){const group=items.filter(i=>i.category===category);const live=group.filter(i=>i.label!=='Rejected');if(!live.length&&group.some(i=>i.label==='Rejected'))continue;if(live.some(i=>i.label==='Missing'||i.label==='Unclear'))questions.push({id:`question-${category}`,category,text:CATEGORY_QUESTION[lang][category],priority:['project_goal','deliverables','features'].includes(category)?'High':'Medium',status:'open',answer:''});}
  const finalQuestions=questions.map(q=>{const answer=answers[q.id]??answers[q.category]??'';return String(answer).trim()?{...q,status:'answered',answer:String(answer).trim()}:q;});
  const brief={};
  for(const category of CATEGORY_ORDER){const label=LABELS[lang][category];const answer=finalQuestions.find(q=>q.category===category&&q.status==='answered')?.answer;const vals=[...new Set(items.filter(i=>i.category===category&&i.label==='Confirmed'&&i.value).map(i=>i.value))];brief[label]=answer|| (category==='budget'?(formatBudget(budget)||TBC[lang]):category==='dates'?(deadline.date||TBC[lang]):vals.join('; ')||TBC[lang]);}
  const checklist=items.filter(i=>['deliverables','features'].includes(i.category)&&i.label==='Confirmed').map((i,n)=>({id:`check-${n+1}`,text:i.value??i.quote,done:false,sourceQuote:i.quote}));
  return {id:randomUUID(),originalText,language:lang,items,brief,checklist,questions:finalQuestions,budget:budget.amount,budgetCurrency:budget.currency,deadline:deadline.date,createdAt:new Date().toISOString()};
}
