// Frontend-only AI simulation: text parsing + filtering + scoring (English and Arabic).
// To use a real model later, keep the askAI(query, products, stores) signature and call your API inside it.
const TYPES={hoodie:'hoodie',hoodies:'hoodie',sweatshirt:'hoodie',tee:'tee',tees:'tee','t-shirt':'tee','t-shirts':'tee',tshirt:'tee',shirt:'shirt',shirts:'shirt',polo:'polo',jeans:'jeans',pants:'pants',trousers:'pants',joggers:'pants',jacket:'jacket',jackets:'jacket',blazer:'jacket',shoes:'shoes',sneakers:'shoes',sandals:'shoes',loafers:'shoes',dress:'dress',abaya:'abaya',cap:'cap',bag:'bag',tote:'bag',belt:'belt',
  // Arabic (written after normalization: no diacritics, alef/ya/ta-marbuta unified, leading "ال" removed)
  هودي:'hoodie',هوديز:'hoodie',هوديه:'hoodie',سويتشيرت:'hoodie',تيشيرت:'tee',تيشرت:'tee',تيشيرتات:'tee',بلوزه:'tee',قميص:'shirt',قمصان:'shirt',بولو:'polo',جينز:'jeans',بنطلون:'pants',بنطال:'pants',بناطيل:'pants',بنطلونات:'pants',جاكيت:'jacket',جاكت:'jacket',جاكيتات:'jacket',سترات:'jacket',سترهً:'jacket',بدله:'jacket',بليزر:'jacket',حذاء:'shoes',جزمه:'shoes',جزم:'shoes',كوتشي:'shoes',كوتشيات:'shoes',سنيكرز:'shoes',صندل:'shoes',شبشب:'shoes',فستان:'dress',فساتين:'dress',عبايه:'abaya',عبايات:'abaya',عباءه:'abaya',كاب:'cap',قبعه:'cap',شنطه:'bag',حقيبه:'bag',شنط:'bag',حزام:'belt'};
const COLORS={black:'Black',white:'Cream',cream:'Cream',beige:'Stone',stone:'Stone',grey:'Grey',gray:'Grey',navy:'Navy',olive:'Olive',green:'Olive',blue:'Blue',brown:'Brown',red:'Red',pink:'Pink',yellow:'Yellow',purple:'Purple',orange:'Orange',احمر:'Red',حمرا:'Red',وردي:'Pink',اصفر:'Yellow',بنفسجي:'Purple',برتقالي:'Orange',
  اسود:'Black',سوداء:'Black',سوده:'Black',ابيض:'Cream',بيضاء:'Cream',بيضا:'Cream',كريمي:'Cream',كريم:'Cream',بيج:'Stone',رمادي:'Grey',كحلي:'Navy',نيلي:'Navy',زيتي:'Olive',اخضر:'Olive',ازرق:'Blue',زرقاء:'Blue',بني:'Brown'};
const STYLES={oversized:'oversized',linen:'linen',wide:'wide',slim:'slim',zip:'zip',cargo:'cargo',knit:'knit',denim:'denim',summer:'summer',wedding:'wedding',formal:'formal',casual:'casual',school:'school',
  اوفرسايز:'oversized',واسع:'oversized',كتان:'linen',ضيق:'slim',سليم:'slim',سحاب:'zip',زيب:'zip',كارجو:'cargo',تريكو:'knit',صيفي:'summer',صيفيه:'summer',فرح:'wedding',زفاف:'wedding',عرس:'wedding',رسمي:'formal',كلاسيك:'formal',كاجوال:'casual',يومي:'casual',مدرسه:'school',مدرسي:'school'};
const GENDER={women:'women',woman:'women',girl:'women',ladies:'women',حريمي:'women',نسائي:'women',نساء:'women',ستاتي:'women',men:'men',man:'men',male:'men',رجالي:'men',رجال:'men',kid:'kids',kids:'kids',boy:'kids',boys:'kids',child:'kids',children:'kids',اطفال:'kids',طفل:'kids',اطفالي:'kids',ولادي:'kids',بناتي:'kids'};
export const isArabic=s=>/[\u0600-\u06FF]/.test(s);
const norm=s=>s.toLowerCase().replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٬,،]/g,'')
  .replace(/تي\s+شيرت/g,'تيشيرت').replace(/t\s+shirt/g,'t-shirt').replace(/بنطلون\s+جينز|بنطال\s+جينز/g,'جينز');
const look=(map,w)=>map[w]??map[w.replace(/^(وال|بال|لل|ال|ل|ب|و)/,'')];
export function parse(q){
  const t=norm(q),w=t.split(/[^\p{L}\p{N}-]+/u).filter(Boolean);
  const m=t.match(/(?:under|below|less than|up to|max|within|اقل من|تحت|لا يزيد عن|بحد اقصي|حد اقصي|اقصي)\s*(?:egp|جنيه)?\s*(\d+)/);
  return{type:w.map(x=>look(TYPES,x)).find(Boolean),color:w.map(x=>look(COLORS,x)).find(Boolean),gender:w.map(x=>look(GENDER,x)).find(Boolean)||null,
    max:m?+m[1]:null,styles:[...new Set(w.map(x=>look(STYLES,x)).filter(Boolean))]};
}
const TXT={
  en:{more:'Tell me a bit more: a type of clothing, a color or a budget.',found:(n,s)=>`I found ${n} match${n>1?'es':''} in ${s}.`,near:'No exact match for that. These are the closest options.',none:'Nothing close right now. Try a different color or a higher budget.'},
  ar:{more:'قولي أكتر شوية: نوع الهدوم أو اللون أو الميزانية.',found:(n,s)=>`لقيت ${n} ${n>2&&n<11?'نتايج':'نتيجة'} في ${s}.`,near:'مفيش نتيجة مطابقة تماماً. دي أقرب الاختيارات.',none:'مفيش حاجة قريبة دلوقتي. جرب لون تاني أو ميزانية أكبر.'}};
export function askAI(q,products,stores){
  const T=TXT[isArabic(q)?'ar':'en'],c=parse(q),st=stores.find(s=>q.toLowerCase().includes(s.name.toLowerCase())),checks=[];
  if(c.type)checks.push(p=>p.type===c.type);
  if(c.color)checks.push(p=>p.colors.includes(c.color));
  if(c.gender)checks.push(p=>!['men','women','kids'].includes(p.cat)||p.cat===c.gender);
  if(c.max)checks.push(p=>p.price<=c.max);
  c.styles.forEach(s=>checks.push(p=>p.tags.includes(s)||p.name.toLowerCase().includes(s)));
  if(st)checks.push(p=>p.store===st.id);
  if(!checks.length)return{reply:T.more,items:[]};
  const scored=products.filter(p=>p.stock>0).map(p=>({p,n:checks.filter(f=>f(p)).length})).sort((a,b)=>b.n-a.n||b.p.rating-a.p.rating);
  const exact=scored.filter(x=>x.n===checks.length);
  if(exact.length){const names=[...new Set(exact.map(x=>stores.find(s=>s.id===x.p.store)?.name))];
    return{reply:T.found(exact.length,names.slice(0,3).join(isArabic(q)?'، ':', ')),items:exact.slice(0,3).map(x=>x.p)};}
  const near=scored.filter(x=>x.n>0).slice(0,3);
  return near.length?{reply:T.near,items:near.map(x=>x.p)}:{reply:T.none,items:[]};
}
