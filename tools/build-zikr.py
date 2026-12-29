"""Duo, kalima, hadis, 99 ism va oyat vaqtlarini yig'adi: python3 -I tools/build-zikr.py <manba-papka> <public>
Manbalar: adh.json (Hisnul muslim), cat.json (ikkinchi matn, solishtirish uchun), hd/h*.json (hadeethenc.com, o'zbekcha), tm/*.json (mp3quran.net)."""
import json,sys,os,re
src,pub=sys.argv[1:3]
J=lambda p:json.load(open(os.path.join(src,p),encoding='utf8'))
adh={x['filename']:x['text'] for c in J('adh.json') for x in c['array']}
cat=J('cat.json'); cat=cat if isinstance(cat,list) else next(v for v in cat.values() if isinstance(v,list) and len(v)>300)
lib={x['file']:x.get('arabic') or '' for x in cat}
def sk(t):
    t=re.sub('[أإآٱ]','ا',t).replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي').replace('\u0670','').replace('هذا','هذا')
    return ''.join(c for c in t if '\u0621'<=c<='\u064a' and c not in 'ءـ')
LS=[sk(t) for t in lib.values() if t]
def ar(k):
    if k.startswith('audio/'): return lib[k].strip()
    t=adh[k]; t=re.sub(r'\[\s*وإذا أمسى.*','',t,flags=re.S); t=re.sub(r'\((?:[^()]*?(?:مر|مِرَ|مَرَّ|عشر|عَشْر|ثلاث|ثَلاَث|سبع|سَبْع|أربع|مائة|مِائَة|مائ|إذا أ)[^()]*)\)','',t)
    t=re.sub(r'\)\)\s*(?:عَشْرَ|بَعْدَ|،|عَقِبَ).*$','',t,flags=re.S)
    t=re.sub(r'[\(\)\[\]﴿﴾]','',t); t=re.sub(r'\s+([،.؛:])',r'\1',re.sub(r'\s+',' ',t)).strip(' .،')
    t=re.sub(r'^يَقُولُ:\s*','',t).replace(' *','،')
    for a,b in FIX: t=t.replace(a,b)
    return t
# Manbadagi harf va harakat xatolari
FIX=[('بِفَضْلِكِ','بِفَضْلِكَ'),('إلاَّ','إِلاَّ'),('وَلَاَ','وَلَا'),('بأْسَ','بَأْسَ'),('أَسْاَلُ','أَسْأَلُ'),('الْمُسْتَقدِمِينَ','الْمُسْتَقْدِمِينَ'),('وَالْمُسْتأْخِرِينَ','وَالْمُسْتَأْخِرِينَ'),('وَخَيرَ','وَخَيْرَ'),('عَلَيهِ تَوَكَّلتُ','عَلَيْهِ تَوَكَّلْتُ'),('أَسْتَغيثُ','أَسْتَغِيثُ'),('وَالْخَبائِث','وَالْخَبَائِثِ'),('فَإِن أَمْسَكْتَ نَفْسِي فارْحَمْهَا','فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا'),('الْعَظيمَ','الْعَظِيمَ'),('يَشْفيَكَ','يَشْفِيَكَ'),('وَالْخَليفَةُ','وَالْخَلِيفَةُ'),('إِنّا نَسْأَلُكَ','إِنَّا نَسْأَلُكَ'),('مَحمُوداً','مَحْمُوداً'),('مِنْ بَينِ','مِنْ بَيْنِ'),('رَزَقْتَهُم،','رَزَقْتَهُمْ،'),('السّمَاءِ','السَّمَاءِ'),('الْحَمْدُ للَّهِ','الْحَمْدُ لِلَّهِ'),('رَبَّاً','رَبّاً'),('مَقَامَاً','مَقَاماً'),('خَيْرَاً','خَيْراً')]
M='Muslim';B='Buxoriy';AD='Abu Dovud';T='Termiziy';IM='Ibn Moja'
# (kalit, necha marta, sarlavha, o'zbekcha ma'nosi, manba)
D={}
D['tong']=('Tonggi zikrlar','Bomdoddan keyin, quyosh chiqquncha',[
 ('q',2,255,255,1,'Oyatal kursiy'),('q',112,1,4,3,'Ixlos surasi'),('q',113,1,5,3,'Falaq surasi'),('q',114,1,6,3,'Nos surasi'),('h',6082),
 ('77',1,'Tongga yetganda','Tongga yetdik, mulk ham Allohniki bo‘lib tongga yetdi. Hamd Allohga xos. Yolg‘iz Allohdan boshqa iloh yo‘q, Uning sherigi yo‘q. Mulk Uniki, hamd Unga xos va U har narsaga qodir. Rabbim, Sendan shu kundagi va undan keyingi yaxshilikni so‘rayman, shu kundagi va undan keyingi yomonlikdan panoh so‘rayman. Rabbim, dangasalikdan va keksalik yomonligidan panoh so‘rayman. Rabbim, do‘zax azobidan va qabr azobidan panoh so‘rayman.',f'{M} 2723'),
 ('78',1,'Sen bilan tongga yetdik','Allohim, Sening yording bilan tongga yetdik va Sening yording bilan kechga yetamiz. Sen bilan yashaymiz, Sen bilan o‘lamiz va qayta tirilib Sening huzuringga boramiz.',f'{T} 3391, {AD} 5068'),
 ('h',5503),
 ('81',1,'Ne’matlar shukri','Allohim, tongda menga yoki maxluqotlaringdan biriga yetgan har bir ne’mat yolg‘iz Sendandir, sheriging yo‘q. Hamd Senga xos, shukr Sengadir.',f'{AD} 5073'),
 ('82',3,'Sog‘liq so‘rash','Allohim, badanimga ofiyat ber. Allohim, eshitishimga ofiyat ber. Allohim, ko‘rishimga ofiyat ber. Sendan boshqa iloh yo‘q. Allohim, kufrdan va faqirlikdan panoh so‘rayman, qabr azobidan panoh so‘rayman. Sendan boshqa iloh yo‘q.',f'{AD} 5090'),
 ('83',7,'Alloh menga kifoya','Alloh menga kifoya. Undan boshqa iloh yo‘q. Unga tavakkul qildim. U ulug‘ Arshning Rabbidir.',f'{AD} 5081'),
 ('84',1,'Afv va ofiyat','Allohim, Sendan dunyo va oxiratda afv va ofiyat so‘rayman. Allohim, dinim, dunyoyim, ahlim va molimda Sendan afv va ofiyat so‘rayman. Allohim, ayblarimni yop, qo‘rquvlarimni omonlikka aylantir. Allohim, meni oldimdan, orqamdan, o‘ngimdan, chapimdan va ustimdan saqla. Ostimdan halok qilinishimdan ulug‘ligingdan panoh so‘rayman.',f'{AD} 5074, {IM} 3871'),
 ('109',1,'Nafs va shayton yomonligidan','Allohim, g‘ayb va oshkorani biluvchi, osmonlar va yerni yaratuvchi, har narsaning Rabbi va egasi! Sendan boshqa iloh yo‘qligiga guvohlik beraman. Nafsim yomonligidan, shayton yomonligidan va uning shirkka chorlashidan, o‘zimga yomonlik qilishimdan yoki uni bir musulmonga yetkazishimdan panoh so‘rayman.',f'{T} 3392, {AD} 5067'),
 ('86',3,'Hech narsa zarar qilmasligi uchun','Allohning ismi bilan. Uning ismi bilan birga yerda ham, osmonda ham hech narsa zarar bera olmaydi. U eshituvchi va biluvchidir.',f'{AD} 5088, {T} 3388'),
 ('87',3,'Rozi bo‘ldim','Allohni Rabb, Islomni din, Muhammad sollallohu alayhi vasallamni payg‘ambar deb rozi bo‘ldim.',f'{AD} 5072, {T} 3389'),
 ('88',1,'Yo Hayyu, yo Qayyum','Ey tirik va barchani tutib turuvchi Zot! Rahmating bilan yordam so‘rayman. Barcha ishlarimni isloh qil va meni ko‘z ochib yumguncha ham o‘z holimga tashlab qo‘yma.','Hokim 1/545'),
 ('94',3,'Yaratganlari adadicha','Maxluqotlari adadicha, O‘zi rozi bo‘lguncha, Arshi vaznicha va kalimalari siyohi miqdoricha Allohni poklab, Unga hamd aytaman.',f'{M} 2726'),
 ('95',1,'Foydali ilm so‘rash','Allohim, Sendan foydali ilm, pokiza rizq va qabul qilinadigan amal so‘rayman.',f'{IM} 925'),
 ('h',5516),('h',5517)])
D['kech']=('Kechki zikrlar','Asrdan keyin, tun kirguncha',[
 ('q',2,255,255,1,'Oyatal kursiy'),('q',2,285,286,1,'Baqara surasining oxirgi ikki oyati'),('h',6274),('q',112,1,4,3,'Ixlos surasi'),('q',113,1,5,3,'Falaq surasi'),('q',114,1,6,3,'Nos surasi'),
 ('audio/adhkar/evening/01-comprehensive-evening-supplication-amsayna.mp3',1,'Kechga yetganda','Kechga yetdik, mulk ham Allohniki bo‘lib kechga yetdi. Hamd Allohga xos. Yolg‘iz Allohdan boshqa iloh yo‘q, Uning sherigi yo‘q. Mulk Uniki, hamd Unga xos va U har narsaga qodir. Rabbim, Sendan shu kechadagi va undan keyingi yaxshilikni so‘rayman, shu kechadagi va undan keyingi yomonlikdan panoh so‘rayman. Rabbim, dangasalikdan va keksalik yomonligidan panoh so‘rayman. Rabbim, do‘zax azobidan va qabr azobidan panoh so‘rayman.',f'{M} 2723'),
 ('audio/adhkar/evening/02-by-you-we-enter-the-evening.mp3',1,'Sen bilan kechga yetdik','Allohim, Sening yording bilan kechga yetdik va Sening yording bilan tongga yetamiz. Sen bilan yashaymiz, Sen bilan o‘lamiz, qaytish ham Sengadir.',f'{T} 3391'),
 ('h',5503),
 ('audio/adhkar/evening/05-evening-gratitude-for-every-blessing.mp3',1,'Ne’matlar shukri','Allohim, kechda menga yoki maxluqotlaringdan biriga yetgan har bir ne’mat yolg‘iz Sendandir, sheriging yo‘q. Hamd Senga xos, shukr Sengadir.',f'{AD} 5073'),
 ('82',3,'Sog‘liq so‘rash','Allohim, badanimga ofiyat ber. Allohim, eshitishimga ofiyat ber. Allohim, ko‘rishimga ofiyat ber. Sendan boshqa iloh yo‘q. Allohim, kufrdan va faqirlikdan panoh so‘rayman, qabr azobidan panoh so‘rayman. Sendan boshqa iloh yo‘q.',f'{AD} 5090'),
 ('83',7,'Alloh menga kifoya','Alloh menga kifoya. Undan boshqa iloh yo‘q. Unga tavakkul qildim. U ulug‘ Arshning Rabbidir.',f'{AD} 5081'),
 ('84',1,'Afv va ofiyat','Allohim, Sendan dunyo va oxiratda afv va ofiyat so‘rayman. Allohim, dinim, dunyoyim, ahlim va molimda Sendan afv va ofiyat so‘rayman. Allohim, ayblarimni yop, qo‘rquvlarimni omonlikka aylantir. Allohim, meni oldimdan, orqamdan, o‘ngimdan, chapimdan va ustimdan saqla. Ostimdan halok qilinishimdan ulug‘ligingdan panoh so‘rayman.',f'{AD} 5074, {IM} 3871'),
 ('86',3,'Hech narsa zarar qilmasligi uchun','Allohning ismi bilan. Uning ismi bilan birga yerda ham, osmonda ham hech narsa zarar bera olmaydi. U eshituvchi va biluvchidir.',f'{AD} 5088, {T} 3388'),
 ('87',3,'Rozi bo‘ldim','Allohni Rabb, Islomni din, Muhammad sollallohu alayhi vasallamni payg‘ambar deb rozi bo‘ldim.',f'{AD} 5072, {T} 3389'),
 ('97',3,'Allohning mukammal kalimalari bilan','Allohning mukammal kalimalari bilan U yaratgan narsalarning yomonligidan panoh so‘rayman.',f'{M} 2709'),
 ('h',5516)])
D['namoz']=('Namozdan keyin','Farz namozidan salom bergach',[
 ('h',10947),('h',65102),('h',6203),('h',10948),('q',2,255,255,1,'Oyatal kursiy'),('h',10950),('q',112,1,4,1,'Ixlos surasi'),('q',113,1,5,1,'Falaq surasi'),('q',114,1,6,1,'Nos surasi'),('h',10930),('h',3103)])
D['uyqu']=('Uyqudan oldin','Yotganda va uyg‘onganda',[
 ('q',2,255,255,1,'Oyatal kursiy'),('q',112,1,4,3,'Ixlos surasi'),('q',113,1,5,3,'Falaq surasi'),('q',114,1,6,3,'Nos surasi'),
 ('105',1,'Yotayotganda','Allohim, Sening isming bilan o‘laman (uxlayman) va tirilaman (uyg‘onaman).',f'{B} 6324'),
 ('102',1,'Yonboshlaganda','Rabbim, Sening isming bilan yonimni yerga qo‘ydim va Sening isming bilan ko‘taraman. Jonimni olib qolsang, unga rahm qil. Qaytarsang, solih bandalaringni saqlaganing kabi uni saqla.',f'{B} 6320, {M} 2714'),
 ('104',3,'Azobdan saqlanish','Allohim, bandalaringni qayta tiriltiradigan kunda meni azobingdan saqla.',f'{AD} 5045'),
 ('t',33,'سُبْحَانَ اللَّهِ','Subhanalloh','Alloh barcha nuqsondan pok.',f'{B} 5362, {M} 2727'),('t',33,'الْحَمْدُ لِلَّهِ','Alhamdulillah','Hamd Allohga xos.',f'{B} 5362, {M} 2727'),('t',34,'اللَّهُ أَكْبَرُ','Allohu akbar','Alloh eng ulug‘.',f'{B} 5362, {M} 2727'),
 ('108',1,'Ne’matga hamd','Bizni yedirgan, ichirgan, kifoya qilgan va boshpana bergan Allohga hamd bo‘lsin. Qanchalar borki, ularga kifoya qiluvchi ham, boshpana beruvchi ham yo‘q.',f'{M} 2715'),
 ('111',1,'Eng oxirgi so‘z','Allohim, o‘zimni Senga topshirdim, ishimni Senga havola qildim, yuzimni Senga qaratdim, orqamni Senga tayadim. Senga umid qilib va Sendan qo‘rqib shunday qildim. Sendan qochib boradigan va najot topadigan joy yo‘q, faqat Senga. Nozil qilgan kitobingga va yuborgan payg‘ambaringga iymon keltirdim.',f'{B} 6313, {M} 2710'),
 ('1',1,'Uyg‘onganda','Bizni o‘ldirgandan (uxlatgandan) keyin tiriltirgan (uyg‘otgan) Allohga hamd bo‘lsin. Qayta tirilish ham Uning huzurigadir.',f'{B} 6312')])
D['kun']=('Kundalik duolar','Uy, taom, yo‘l va boshqa holatlar',[
 ('16',1,'Uydan chiqqanda','Allohning ismi bilan. Allohga tavakkul qildim. Kuch va quvvat faqat Alloh bilandir.',f'{AD} 5095, {T} 3426'),('h',3037),
 ('t',1,'بِسْمِ اللَّهِ','Taomdan oldin','Allohning ismi bilan.',f'{AD} 3767'),('t',1,'بِسْمِ اللَّهِ فِي أَوَّلِهِ وَآخِرِهِ','Taom boshida Bismilloh esdan chiqsa','Boshida ham, oxirida ham Allohning ismi bilan.',f'{AD} 3767'),
 ('180',1,'Taomdan keyin','Mendan hech qanday kuch va quvvat bo‘lmagan holda menga bu taomni yedirgan va uni rizq qilib bergan Allohga hamd bo‘lsin.',f'{AD} 4023, {T} 3458'),
 ('182',1,'Mezbon haqiga','Allohim, ularga bergan rizqingga baraka ber, ularni mag‘firat qil va ularga rahm qil.',f'{M} 2042'),
 ('10',1,'Hojatxonaga kirishdan oldin','Allohning ismi bilan. Allohim, erkak va ayol shaytonlar yomonligidan panoh so‘rayman.',f'{B} 142, {M} 375'),('11',1,'Hojatxonadan chiqqanda','Mag‘firatingni so‘rayman.',f'{AD} 30, {T} 7'),
 ('13',1,'Tahoratdan keyin','Yolg‘iz Allohdan boshqa iloh yo‘qligiga, Uning sherigi yo‘qligiga guvohlik beraman. Muhammad Uning bandasi va rasuli ekaniga guvohlik beraman.',f'{M} 234'),('14',1,'Tahoratdan keyin (davomi)','Allohim, meni ko‘p tavba qiluvchilardan qil va meni poklanuvchilardan qil.',f'{T} 55'),
 ('h',65092),('h',65086),('h',65087),
 ('25',1,'Azondan keyin','Allohim, ey bu mukammal da’vat va qoim bo‘ladigan namozning Rabbi! Muhammadga vasila va fazilatni ber, uni O‘zing va’da qilgan maqtovli maqomda tiriltir.',f'{B} 614 (oxirgi jumla Bayhaqiy rivoyatida)'),
 ('207',1,'Safarga chiqqanda','Alloh eng ulug‘ (3 marta). Bizga buni bo‘ysundirgan Zot pokdir, o‘zimiz bunga qodir emas edik. Albatta, biz Rabbimizga qaytuvchimiz. Allohim, bu safarimizda Sendan yaxshilik, taqvo va O‘zing rozi bo‘ladigan amal so‘raymiz. Allohim, bu safarimizni yengil qil, uzog‘ini yaqin qil. Allohim, safarda hamrohimiz, ahlimizga orqada qarab turuvchi Sensan. Allohim, safar mashaqqatidan, xafa qiladigan ko‘rinishdan, mol va ahlimizga yomon holda qaytishdan panoh so‘rayman.',f'{M} 1342'),('h',5932),
 ('172',1,'Yomg‘ir yog‘ganda','Allohim, foydali yomg‘ir qil.',f'{B} 1032'),
 ('t',1,'الْحَمْدُ لِلَّهِ','Aksirganda','Hamd Allohga xos. Eshitgan kishi «yarhamukalloh» (Alloh senga rahm qilsin) deydi, aksirgan kishi «yahdiykumullohu va yuslihu balakum» (Alloh sizlarni hidoyat qilsin va holingizni isloh qilsin) deb javob beradi.',f'{B} 6224'),
 ('193',1,'G‘azablanganda','Quvilgan shaytondan Alloh panoh bersin.',f'{B} 6115, {M} 2610'),
 ('190',1,'Yangi turmush qurganga','Alloh senga baraka bersin, ustingga baraka yog‘dirsin va ikkingizni yaxshilikda jam qilsin.',f'{AD} 2130, {T} 1091'),
 ('198',1,'Yaxshilik qilgan kishiga','Alloh senga yaxshilik bilan mukofot bersin.',f'{T} 2035'),
 ('196',1,'Majlis tugaganda','Allohim, Seni poklab yod etaman va Senga hamd aytaman. Sendan boshqa iloh yo‘qligiga guvohlik beraman. Sendan mag‘firat so‘rayman va Senga tavba qilaman.',f'{AD} 4859, {T} 3433')])
D['qiyin']=('Qiyinchilik va g‘amda','G‘am, qarz, kasallik va musibatda',[
 ('q',21,87,87,1,'Yunus alayhissalom duosi'),
 ('122',1,'Qattiq g‘amda','Ulug‘ va halim Allohdan boshqa iloh yo‘q. Ulug‘ Arsh Rabbi Allohdan boshqa iloh yo‘q. Osmonlar Rabbi, yer Rabbi va karim Arsh Rabbi Allohdan boshqa iloh yo‘q.',f'{B} 6346, {M} 2730'),
 ('121',1,'G‘am va tashvishdan','Allohim, g‘am va qayg‘udan, ojizlik va dangasalikdan, baxillik va qo‘rqoqlikdan, qarz og‘irligidan va kishilar zulmidan panoh so‘rayman.',f'{B} 6369'),
 ('136',1,'Qarzdan qutulish','Allohim, haloling bilan haromingdan behojat qil va fazling bilan O‘zingdan boshqadan behojat qil.',f'{T} 3563'),
 ('139',1,'Ish qiyin bo‘lganda','Allohim, Sen oson qilgan narsadan boshqa oson narsa yo‘q. Xohlasang, qiyinchilikni ham oson qilasan.','Ibn Hibbon 974'),
 ('147',1,'Kasalni ko‘rganda','Zarari yo‘q, inshaalloh, bu (gunohlardan) poklovchidir.',f'{B} 5656'),('148',7,'Kasalga shifo so‘rash','Ulug‘ Allohdan, ulug‘ Arshning Rabbidan senga shifo berishini so‘rayman.',f'{AD} 3106, {T} 2083'),
 ('154',1,'Musibat yetganda','Albatta, biz Allohnikimiz va albatta, biz Unga qaytuvchimiz. Allohim, musibatimda menga ajr ber va o‘rniga undan yaxshirog‘ini ber.',f'{M} 918'),
 ('165',1,'Qabristonga borganda','Assalomu alaykum, ey bu diyorning mo‘min va musulmon ahli! Inshaalloh, biz ham sizlarga qo‘shilamiz. Alloh bizdan oldin ketganlarga ham, keyin qoladiganlarga ham rahm qilsin. Allohdan bizga va sizlarga ofiyat so‘rayman.',f'{M} 974, 975')])
D['quron']=('Qur’ondagi duolar','Alafasy ovozida eshitish mumkin',[('q',2,201,201,1,'Ikki dunyo yaxshiligi'),('q',2,127,127,1,'Amal qabul bo‘lishi uchun'),('q',2,286,286,1,'Yengillik va mag‘firat'),('q',3,8,8,1,'Hidoyatda sobit bo‘lish'),('q',3,147,147,1,'Sabot va g‘alaba'),('q',3,173,173,1,'Alloh kifoya'),('q',7,23,23,1,'Tavba'),('q',14,40,40,1,'Namozda barqaror bo‘lish'),('q',14,41,41,1,'Ota-ona va mo‘minlar uchun'),('q',17,24,24,1,'Ota-onaga rahmat so‘rash'),('q',18,10,10,1,'Ishda to‘g‘ri yo‘l'),('q',20,25,28,1,'Ish osonligi va so‘z ravonligi'),('q',20,114,114,1,'Ilm so‘rash'),('q',21,83,83,1,'Ayyub alayhissalom duosi'),('q',21,87,87,1,'Yunus alayhissalom duosi'),('q',21,89,89,1,'Farzand so‘rash'),('q',23,97,98,1,'Shayton vasvasasidan'),('q',23,118,118,1,'Rahmat so‘rash'),('q',25,65,65,1,'Jahannam azobidan'),('q',25,74,74,1,'Oila va farzandlar uchun'),('q',28,24,24,1,'Yaxshilikka muhtojlik'),('q',40,60,60,1,'Alloh duoga ijobat qiladi'),('q',46,15,15,1,'Shukr va ota-ona haqqi'),('q',59,10,10,1,'Kek va adovatdan poklanish'),('q',71,28,28,1,'Ota-ona va mo‘minlarga mag‘firat')])
K='audio/kalimas/'
D['kalima']=('Kalimalar','Yodlash uchun',[
 (K+'01-tayyibah-purity.mp3',1,'Kalimai toyyiba','Allohdan boshqa iloh yo‘q, Muhammad Allohning rasulidir.','Laa ilaaha illallohu Muhammadur rosululloh'),
 (K+'02-shahadah-testimony.mp3',1,'Kalimai shahodat','Yolg‘iz Allohdan boshqa iloh yo‘qligiga, Uning sherigi yo‘qligiga guvohlik beraman va Muhammad Uning bandasi va rasuli ekaniga guvohlik beraman.','Ashhadu allaa ilaaha illallohu vahdahu laa shariyka lahu va ashhadu anna Muhammadan ’abduhu va rosuluh'),
 (K+'04-tawhid-oneness.mp3',1,'Kalimai tavhid','Yolg‘iz Allohdan boshqa iloh yo‘q, Uning sherigi yo‘q. Mulk Uniki, hamd Unga xos. U tiriltiradi va o‘ldiradi. U tirik, hech qachon o‘lmaydi. U ulug‘lik va ikrom sohibi. Yaxshilik Uning qo‘lida va U har narsaga qodir.','Laa ilaaha illallohu vahdahu laa shariyka lah, lahul mulku va lahul hamdu yuhyi va yumiytu va huva hayyul laa yamuutu abadan abada, zul jalaali val ikrom, biyadihil xoyr, va huva ’alaa kulli shay’in qodiyr'),
 (K+'03-tamjid-glorification.mp3',1,'Kalimai tamjid','Alloh pokdir, hamd Allohga xos, Allohdan boshqa iloh yo‘q va Alloh eng ulug‘dir. Kuch va quvvat faqat oliy va ulug‘ Alloh bilandir.','Subhaanallohi valhamdu lillahi va laa ilaaha illallohu vallohu akbar, va laa havla va laa quvvata illaa billahil ’aliyyil ’aziym'),
 (K+'05-istighfar-penitence.mp3',1,'Kalimai istig‘for','Qasddan yoki xato bilan, yashirin yoki oshkora qilgan har bir gunohim uchun Rabbim Allohdan mag‘firat so‘rayman. Biladigan gunohimdan ham, bilmaydigan gunohimdan ham Unga tavba qilaman. Albatta, Sen g‘ayblarni biluvchi, ayblarni yopuvchi va gunohlarni kechiruvchisan. Kuch va quvvat faqat oliy va ulug‘ Alloh bilandir.',''),
 (K+'06-radd-ul-kufr-rejection-of-disbelief.mp3',1,'Kalimai raddi kufr','Allohim, bilib turib Senga biror narsani sherik qilishdan panoh so‘rayman va bilmaganim uchun mag‘firat so‘rayman. Undan tavba qildim. Kufr, shirk, yolg‘on, g‘iybat, bid’at, chaqimchilik, fahsh ishlar, bo‘hton va barcha gunohlardan yuz o‘girdim. Musulmon bo‘ldim va aytaman: Allohdan boshqa iloh yo‘q, Muhammad Allohning rasulidir.','')])
D['hadis']=('Zikr va duo fazilati','Sahih va hasan hadislar',[('h',i) for i in (5507,5475,6211,3567,3575,3007,3719,66541,65004,5496,5509,4316,5382,5502,5377,6112,6259,4558,65013,65105,3104,65101,4817)])
D['ramazon']=('Ramazon duolari','Saharlik, iftor va Qadr kechasi',[
 ('t',1,'نَوَيْتُ أَنْ أَصُومَ صَوْمَ شَهْرِ رَمَضَانَ مِنَ الْفَجْرِ إِلَى الْمَغْرِبِ خَالِصًا لِلَّهِ تَعَالَى','Saharlikda ro‘za niyati','Ramazon oyi ro‘zasini subhdan shomgacha Alloh taolo uchun xolis tutishni niyat qildim.','Niyat dilda qilinadi. Bu matn hadis emas, niyatni eslatish uchun aytiladi.'),
 ('176',1,'Iftorda','Chanqoq ketdi, tomirlar namlandi va inshaalloh, ajr sobit bo‘ldi.',f'{AD} 2357'),
 ('audio/adhkar/fasting/073-01-iftar-at-a-hosts-home.mp3',1,'Iftorga chaqirgan mezbon haqiga','Huzuringizda ro‘zadorlar iftor qilsin, taomingizni yaxshilar yesin va farishtalar sizlarga salovat aytsin.',f'{AD} 3854'),
 ('75x',1,'Birov so‘ksa yoki urishsa','Men ro‘zadorman, men ro‘zadorman.',f'{B} 1894, {M} 1151'),
 ('t',1,'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي','Qadr kechasida','Allohim, Sen afv qiluvchisan, afv qilishni yaxshi ko‘rasan, meni afv qil.',f'{T} 3513')])
sura=lambda s:json.load(open(f'{pub}/data/{s}.json',encoding='utf8'))
out={};H={};warn=[]
for k,(n,sub,L) in D.items():
    it=[]
    for x in L:
        if x[0]=='q': _,s,a,b,c,t=x; assert b<=len(sura(s)['a']); it.append({'q':[s,a,b],'c':c,'n':t})
        elif x[0]=='h':
            i=x[1]; d=J(f'hd/h{i}.json'); assert d['hadeeth'] and d['hadeeth_ar'] and d['grade']; H[i]=1
            it.append({'h':i,'n':d['title'].replace('\r','').strip(),'a':d['hadeeth_ar'].strip(),'m':d['hadeeth'].strip(),'g':d['grade'].strip(),'s':d['attribution'].strip()})
        else:
            if x[0]=='t': _,c,a,t,m,s=x
            else:
                key,c,t,m,s=x; a='إِنِّي صَائِمٌ، إِنِّي صَائِمٌ' if key=='75x' else ar(key)
            z=sk(a)
            if not any(z in y or (len(y)>20 and y in z) for y in LS): warn.append((k,t,a))
            o={'a':a,'c':c,'n':t,'m':m}; o['o' if k=='kalima' else 's']=s; it.append(o)
    out[k]={'n':n,'s':sub,'i':it}
json.dump(out,open(f'{pub}/data/zikr.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
V=[]
for s in range(1,115):
    t=J(f'tm/{s}.json'); t=t if isinstance(t,list) else t['data']; t=sorted((x for x in t if x['ayah']),key=lambda x:x['ayah'])
    assert len(t)==len(sura(s)['a']) and all(t[i]['start_time']<=t[i+1]['start_time'] for i in range(len(t)-1))
    V.append([round(x['start_time']/100) for x in t]+[round(t[-1]['end_time']/100)])
json.dump(V,open(f'{pub}/data/vaqt.json','w'),separators=(',',':'))
print({k:len(v['i']) for k,v in out.items()},'ikkinchi manbada topilmagan:',len(warn)); [print(*w,sep=' | ') for w in warn]
