// Mock catalog. Replace with API calls later.
export const STORES=[
['street','Street Store','Streetwear'],['classic','Classic Store','Formal and smart casual'],['kids','Kids Corner','Children clothing'],
['urban','Urban Thread','Everyday basics'],['delta','Delta Denim','Jeans and jackets'],['sole','Sole Society','Sneakers and sandals'],
['modest','Modest House','Abayas and dresses'],['carry','Carry Co.','Bags, belts and caps']
].map(([id,name,desc])=>({id,name,desc}));
export const AREAS=['Assiut City','El Fath','Abnoub','Dairut','Manfalut','Sahel Selim'];
export const sizesFor=c=>c==='shoes'?['40','41','42','43','44']:c==='kids'?['4Y','6Y','8Y','10Y']:c==='accessories'?['One size']:['S','M','L','XL','XXL'];
const ROWS=`Oversized Tee|men|tee|450|street|Black,Cream,Stone|oversized,casual,summer
Zip Hoodie|men|hoodie|950|street|Black,Grey|zip,casual
Oversized Hoodie|men|hoodie|890|street|Black,Cream,Olive|oversized,casual
Cargo Pants|men|pants|780|street|Olive,Black|cargo,casual
Graphic Tee|men|tee|390|street|Cream,Black|casual,summer
Boxy Hoodie|women|hoodie|920|street|Cream,Brown|oversized,casual
Wide-Leg Jeans|men|jeans|890|delta|Stone,Blue|wide,denim
Denim Jacket|men|jacket|1200|delta|Blue,Black|denim,casual
Straight Jeans|women|jeans|820|delta|Blue,Black|denim,slim
Denim Shirt|men|shirt|640|delta|Blue|denim,casual
Mom Jeans|women|jeans|760|delta|Blue,Stone|denim,wide
Linen Shirt|men|shirt|720|classic|Cream,Navy|linen,summer,casual
Slim Chinos|men|pants|680|classic|Stone,Navy|slim,formal
Knit Polo|men|polo|640|classic|Navy,Cream|knit,casual
Wedding Blazer|men|jacket|1900|classic|Black,Navy|formal,wedding
Poplin Shirt|women|shirt|590|classic|Cream,Blue|formal,casual
Pleated Trousers|women|pants|730|classic|Black,Stone|formal,wide
Kids Graphic Tee|kids|tee|280|kids|Cream,Blue|school,casual
Kids Zip Hoodie|kids|hoodie|520|kids|Grey,Navy|zip,school
Kids Jeans|kids|jeans|430|kids|Blue|denim,school
School Polo|kids|polo|240|kids|Cream,Navy|school
Kids Joggers|kids|pants|350|kids|Grey,Black|casual
Kids Denim Jacket|kids|jacket|600|kids|Blue|denim
Court Sneakers|shoes|shoes|1100|sole|Cream,Black|casual
Runner Sneakers|shoes|shoes|1350|sole|Grey,Black|casual
Leather Sandals|shoes|shoes|480|sole|Brown,Black|summer
Slip-On Loafers|shoes|shoes|950|sole|Black,Brown|formal
Chunky Sneakers|shoes|shoes|1250|sole|Cream|oversized,casual
Everyday Abaya|women|abaya|1450|modest|Black,Navy|formal
Linen Abaya|women|abaya|1250|modest|Cream,Olive|linen,summer
Wedding Dress|women|dress|2300|modest|Black,Navy|formal,wedding
Summer Dress|women|dress|830|modest|Cream,Blue|summer,casual
Knit Cardigan|women|jacket|860|modest|Cream,Brown|knit
Basic Tee|women|tee|260|urban|Cream,Black,Grey|casual,summer
Oversized Sweatshirt|women|hoodie|780|urban|Grey,Cream|oversized
Joggers|men|pants|540|urban|Grey,Black|casual
Puffer Jacket|men|jacket|1700|urban|Black,Olive|casual
Canvas Tote|accessories|bag|320|carry|Cream,Black|casual
Leather Belt|accessories|belt|290|carry|Black,Brown|formal
Baseball Cap|accessories|cap|220|carry|Black,Navy|casual,summer`.split('\n');
export const PRODUCTS=ROWS.map((r,i)=>{const [name,cat,type,price,store,colors,tags]=r.split('|');
return{id:i+1,name,cat,type,price:+price,store,colors:colors.split(','),sizes:sizesFor(cat),tags:tags.split(','),
rating:+(4+((i*7)%10)/10).toFixed(1),stock:i===3?0:(i*5)%23+3,desc:'Soft, durable fabric with a clean cut. Machine wash cold and dry in the shade.'}});
