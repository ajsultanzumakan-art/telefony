const RAR=['Обычный','Необычный','Редкий','Эпический','Легендарный','Мифический','Секретный'];
// бренд|модель|цена ₸ (ориентировочно, не сверено с магазинами)|редкость 0-6
const raw=`Redmi|Redmi A3|45000|0
POCO|POCO C65|52000|0
Samsung|Galaxy A05|55000|0
Honor|Honor X5|58000|0
Realme|Realme C53|60000|0
Tecno|Tecno Spark 20|65000|0
Infinix|Infinix Hot 40|68000|0
Redmi|Redmi 13C|72000|0
Samsung|Galaxy A15|95000|1
OPPO|OPPO A58|98000|1
Vivo|Vivo Y36|100000|1
POCO|POCO M6 Pro|105000|1
Redmi|Redmi Note 13|110000|1
Realme|Realme 12|115000|1
Samsung|Galaxy A35|175000|2
iQOO|iQOO Z9|180000|2
OnePlus|OnePlus Nord CE4|190000|2
POCO|POCO X6 Pro|195000|2
Google|Pixel 7a|210000|2
Redmi|Redmi Note 13 Pro+|220000|2
Vivo|Vivo V30|230000|2
Realme|Realme GT 6|260000|3
Samsung|Galaxy S23 FE|280000|3
OnePlus|OnePlus 12R|300000|3
Xiaomi|Xiaomi 13T|310000|3
Apple|iPhone 13|330000|3
Google|Pixel 8|340000|3
Xiaomi|Xiaomi 14T|350000|3
Apple|iPhone 14|380000|3
OnePlus|OnePlus 12|420000|4
iQOO|iQOO 12|430000|4
Apple|iPhone 15|450000|4
Xiaomi|Xiaomi 14|470000|4
Samsung|Galaxy S24|480000|4
Google|Pixel 9|500000|4
Apple|iPhone 16|560000|4
Vivo|Vivo X100 Pro|600000|4
Apple|iPhone 16 Pro|680000|5
Samsung|Galaxy S24 Ultra|720000|5
Xiaomi|Xiaomi 14 Ultra|750000|5
OPPO|OPPO Find X7 Ultra|780000|5
Apple|iPhone 16 Pro Max|800000|5
Samsung|Galaxy S25 Ultra|850000|5
Samsung|Galaxy Z Fold6|1000000|6
Apple|iPhone 17 Pro Max|1100000|6
Samsung|Galaxy Z Fold7|1150000|6
Vivo|Vivo X Fold3 Pro|1300000|6`;
const PHONES=raw.split('\n').map((l,id)=>{const[b,n,p,r]=l.split('|');return{id,b,n,p:+p,r:+r}});
if(PHONES.length!==47)throw new Error('В каталоге должно быть 47 моделей, сейчас '+PHONES.length);
module.exports={PHONES,RAR};
