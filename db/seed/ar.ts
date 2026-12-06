/**
 * Arabic content for the demo dataset, keyed by the English source text.
 * build-sql.ts uses it to fill the "ar" side of each bilingual (_i18n) column.
 */
import { coaches, players } from "./core";

const NAMES: Record<string, string> = {
  // players — first names
  Ahmed: "أحمد", Youssef: "يوسف", Ali: "علي", Hamza: "حمزة", Seif: "سيف", Malek: "مالك", Omar: "عمر", Adam: "آدم",
  Karim: "كريم", Yassin: "ياسين", Zeyad: "زياد", Taym: "تيم", Mostafa: "مصطفى", "Nour Eldin": "نور الدين", Ibrahim: "إبراهيم",
  Marwan: "مروان", Hassan: "حسن", Belal: "بلال", Abdelrahman: "عبد الرحمن", Khaled: "خالد",
  // players — family names
  Mohamed: "محمد", Tarek: "طارق", Hossam: "حسام", Sherif: "شريف", Ashraf: "أشرف", Wael: "وائل", Nabil: "نبيل", Amr: "عمرو",
  Hany: "هاني", Reda: "رضا", Samy: "سامي", Fouad: "فؤاد", Gamal: "جمال", Magdy: "مجدي", Essam: "عصام", Sayed: "سيد", Ramy: "رامي",
};

const PEOPLE: Record<string, string> = {
  "Ahmed Hassan": "أحمد حسن",
  "Karim Mostafa": "كريم مصطفى",
  "Youssef El-Masry": "يوسف المصري",
  "Omar Fathy": "عمر فتحي",
  "Mahmoud Saleh": "محمود صالح",
  "Nadia Farouk": "نادية فاروق",
  "Mohamed Adel": "محمد عادل",
  "Tarek Ibrahim": "طارق إبراهيم",
  "Hossam Ali": "حسام علي",
  "Dina Sherif": "دينا شريف",
  "Khaled Seif": "خالد سيف",
  "Rania Ashraf": "رانيا أشرف",
  "Wael Adam": "وائل آدم",
  "Nabil Karim": "نبيل كريم",
  "Mona Amr": "منى عمرو",
  "Hany Zeyad": "هاني زياد",
  "Sara Ahmed": "سارة أحمد",
  "Reda Mostafa": "رضا مصطفى",
  "Samy Nour": "سامي نور",
  "Heba Fouad": "هبة فؤاد",
  "Gamal Marwan": "جمال مروان",
  "Magdy Hassan": "مجدي حسن",
  "Essam Belal": "عصام بلال",
  "Sayed Abdelrahman": "سيد عبد الرحمن",
  "Nesma Ramy": "نسمة رامي",
  // applicants
  "Ayman Lotfy": "أيمن لطفي",
  "Reem Hassan": "ريم حسن",
  "Sherif Kamal": "شريف كمال",
  "Mai Fathy": "مي فتحي",
  "Tamer Zaki": "تامر زكي",
  "Noha Adel": "نهى عادل",
  Laila: "ليلى", Mahmoud: "محمود", Yahia: "يحيى", Ziad: "زياد", Osama: "أسامة", Adham: "أدهم", Tamer: "تامر", Selim: "سليم", Ayman: "أيمن",
  // opposition scorers
  "K. Adel": "ك. عادل", "M. Fawzy": "م. فوزي", "A. Hamdy": "أ. حمدي", "Y. Ezz": "ي. عز", "S. Mahmoud": "س. محمود", "O. Kamal": "ع. كمال", "H. Saad": "ح. سعد", "R. Nagy": "ر. ناجي",
};

const BRAND: Record<string, string> = {
  "Marine Mada Media": "إعلام مارين مدى",
  "Academy Office": "إدارة الأكاديمية",
  Egypt: "مصر",
  "U8 Marine": "مارين U8",
  "U10 Marine": "مارين U10",
  "U12 Marine": "مارين U12",
  "U14 Marine": "مارين U14",
  "U16 Marine": "مارين U16",
  "U18 Marine": "مارين U18",
};

const PROGRAMS: Record<string, string> = {
  Grassroots: "البراعم",
  Development: "التطوير",
  Advanced: "المتقدم",
  Elite: "النخبة",
  "Ages 5–8": "من 5 إلى 8 سنوات",
  "Ages 9–12": "من 9 إلى 12 سنة",
  "Ages 13–16": "من 13 إلى 16 سنة",
  "Ages 17+": "17 سنة فأكثر",
  "Fall in love with the ball.": "شغف بكرة القدم منذ اللمسة الأولى.",
  "Where technique becomes instinct.": "حين تصبح المهارة عادة.",
  "Think faster than the game.": "قراءة أسرع للمباراة.",
  "The final step before the first team.": "المرحلة الأخيرة قبل الاحتراف.",
  "Play-based sessions that build coordination, confidence and a first touch that sticks.":
    "تدريبات قائمة على اللعب تنمّي التوافق الحركي والثقة وجودة اللمسة الأولى.",
  "The golden age of learning. Technical repetition, positional understanding and competitive league football.":
    "المرحلة الذهبية للتعلّم: تكرار مهاري، وفهم للمراكز، ومشاركة في دوري تنافسي.",
  "Tactical periodisation, strength & conditioning and video analysis for ambitious teenagers.":
    "تخطيط تكتيكي وإعداد بدني وتحليل بالفيديو للاعبين الطموحين.",
  "A high-performance environment preparing players for trials with professional clubs.":
    "بيئة عالية الأداء تُعدّ اللاعبين لاختبارات الأندية المحترفة.",
  "Our youngest players learn through games, not lectures. Every session is designed around maximum ball contact, small-sided play and fundamental movement skills — running, jumping, balancing and changing direction. Coaches track each child's confidence and coordination so parents can see progress from the very first month.":
    "يتعلم لاعبونا الأصغر سناً من خلال اللعب. صُمم كل تدريب لتحقيق أكبر عدد من اللمسات للكرة، مع مباريات مصغّرة ومهارات الحركة الأساسية مثل الجري والقفز والاتزان وتغيير الاتجاه. ويتابع المدربون ثقة كل طفل وتوافقه الحركي ليلمس أولياء الأمور التطور منذ الشهر الأول.",
  "Between nine and twelve, players absorb technique faster than at any other age. The Development program combines high-repetition technical work with the first layers of tactical understanding — positions, shape and when to pass versus dribble. Players enter league fixtures and receive monthly assessments across technical, physical, tactical and mental pillars.":
    "بين التاسعة والثانية عشرة يستوعب اللاعب المهارات أسرع من أي مرحلة أخرى. يجمع برنامج التطوير بين التكرار المهاري المكثف وأسس الفهم التكتيكي، مثل المراكز وشكل الفريق ومتى يمرر اللاعب ومتى يراوغ. ويشارك اللاعبون في مباريات الدوري ويحصلون على تقييم شهري في الجوانب الفنية والبدنية والتكتيكية والذهنية.",
  "Advanced players train like a professional youth team. Weekly microcycles balance tactical units, position-specific work and age-appropriate strength and conditioning. Players review match footage with their coaches and set measurable development goals each month.":
    "يتدرب لاعبو المستوى المتقدم بأسلوب فرق الناشئين المحترفة، في أسبوع تدريبي متوازن يجمع الوحدات التكتيكية والتدريب الخاص بكل مركز والإعداد البدني المناسب للعمر. ويراجع اللاعبون لقطات المباريات مع المدربين ويضعون أهداف تطوير قابلة للقياس كل شهر.",
  "The Elite squad is invitation-only. Players train five times a week, compete in senior youth competition and follow individual performance plans built with our technical director. We manage club trial opportunities, showreels and scouting exposure for every player.":
    "الانضمام إلى فريق النخبة بالدعوة فقط. يتدرب اللاعبون خمس مرات أسبوعياً، ويشاركون في بطولات الشباب، ويتبعون خطط أداء فردية يضعها المدير الفني. كما تتولى الأكاديمية تنسيق فرص الاختبار في الأندية، وإعداد مقاطع الفيديو المهارية، وتعريف الكشافين باللاعبين.",
  "Max 12 per coach": "بحد أقصى 12 لكل مدرب",
  "Max 16 per squad": "بحد أقصى 16 في الفريق",
  "Max 20 per squad": "بحد أقصى 20 في الفريق",
  "Invitation only · 22 players": "بالدعوة فقط · 22 لاعباً",
  "Fundamental movement: balance, agility, coordination": "الحركة الأساسية: الاتزان والرشاقة والتوافق",
  "1,000+ ball touches every session": "أكثر من 1000 لمسة للكرة في كل تدريب",
  "Basic dribbling, stopping and passing": "أساسيات المراوغة والاستلام والتمرير",
  "Small-sided games (3v3, 4v4) to learn decision making": "مباريات مصغّرة (3 ضد 3، 4 ضد 4) لتعلّم اتخاذ القرار",
  "Teamwork, listening and enjoying the game": "روح الفريق، والإنصات، والاستمتاع باللعب",
  "Two-footed passing and receiving under pressure": "التمرير والاستلام بالقدمين تحت الضغط",
  "1v1 attacking and defending": "المواجهات الفردية هجوماً ودفاعاً",
  "Positional play in 7v7 and 9v9 formats": "اللعب المركزي في أنظمة 7 ضد 7 و9 ضد 9",
  "Monthly individual assessments with goals": "تقييمات فردية شهرية مع أهداف واضحة",
  "Competitive league fixtures every other weekend": "مباريات دوري تنافسية كل أسبوعين",
  "Team tactics: pressing, build-up and transitions": "تكتيك الفريق: الضغط، والبناء من الخلف، والتحولات",
  "Position-specific training units": "وحدات تدريب خاصة بكل مركز",
  "Age-appropriate strength & conditioning": "إعداد بدني وقوة مناسبين للسن",
  "Video analysis of every competitive match": "تحليل فيديو لكل مباراة رسمية",
  "Regional league and tournament football": "دوري المنطقة والبطولات",
  "Professional training week and periodisation": "أسبوع تدريبي احترافي وتخطيط للأحمال",
  "Individual performance plans": "خطط أداء فردية",
  "Recovery, nutrition and sports psychology": "الاستشفاء والتغذية وعلم النفس الرياضي",
  "Showreels and scouting exposure": "فيديوهات مهارات وظهور أمام الكشافين",
  "Trial pathways with partner clubs": "مسارات اختبار مع الأندية الشريكة",
};

const COACHES: Record<string, string> = {
  "Head Coach · Technical Director": "المدير الفني · المدرب العام",
  "Lead Coach · U12 & U14": "المدرب الرئيسي · U12 و U14",
  "Goalkeeping Coach": "مدرب حراس المرمى",
  "Strength & Conditioning Coach": "مدرب الإعداد البدني",
  "Grassroots Lead · U8 & U10": "مسؤول البراعم · U8 و U10",
  "UEFA B License": "رخصة UEFA B",
  "CAF A License": "رخصة CAF A",
  "FA Youth Module 3": "شهادة FA للناشئين — المستوى 3",
  "CAF B License": "رخصة CAF B",
  "UEFA C License": "رخصة UEFA C",
  "CAF Goalkeeping B": "رخصة CAF لحراس المرمى B",
  "UEFA GK C": "رخصة UEFA لحراس المرمى C",
  "NSCA-CSCS": "شهادة NSCA-CSCS",
  "BSc Sports Science": "بكالوريوس علوم الرياضة",
  "Child Safeguarding Cert.": "شهادة حماية الطفل",
  "Attacking play": "اللعب الهجومي",
  "Player pathways": "مسارات اللاعبين",
  "Coach education": "تأهيل المدربين",
  "Ball mastery": "التحكم في الكرة",
  "Positional play": "اللعب المركزي",
  "Match analysis": "تحليل المباريات",
  "Shot stopping": "صد التسديدات",
  Distribution: "توزيع الكرة",
  "1v1 situations": "المواجهات الفردية",
  "Youth athletic development": "التطوير البدني للناشئين",
  "Injury prevention": "الوقاية من الإصابات",
  Speed: "السرعة",
  "Early-years coaching": "تدريب الأعمار الصغيرة",
  "Fun-first sessions": "التدريب بالمتعة أولاً",
  Coordination: "التوافق الحركي",
  "A former Alexandria first-division midfielder, Ahmed founded Marine Mada's coaching curriculum in 2017. He oversees every program and personally leads the Elite squad.":
    "لاعب وسط سابق في دوري الدرجة الأولى بالإسكندرية، أسّس منهج التدريب في مارين مدى عام 2017، ويشرف على جميع البرامج ويتولى قيادة فريق النخبة.",
  "Karim spent five years in the youth system of a Cairo Premier League club before joining Marine Mada. His U12 side won the 2026 Alexandria Youth Championship unbeaten.":
    "عمل كريم خمس سنوات في قطاع الناشئين بأحد أندية الدوري الممتاز في القاهرة قبل انضمامه إلى مارين مدى، وقاد فريق تحت 12 سنة للفوز ببطولة الإسكندرية للناشئين 2026 دون هزيمة.",
  "A former professional goalkeeper, Youssef runs dedicated goalkeeping units for every age group from U10 upwards.":
    "حارس مرمى محترف سابق، يشرف على وحدات تدريب حراس المرمى لجميع الفئات بدءاً من U10.",
  "Omar designs age-appropriate physical programs that keep players fast, robust and injury-free through every growth spurt.":
    "يصمم عمر برامج بدنية مناسبة لكل مرحلة عمرية، تحافظ على سرعة اللاعبين وقوتهم وتحميهم من الإصابات خلال مراحل النمو.",
  "Mahmoud makes sure every child's first football experience is joyful. Parents know him as the coach who remembers every player's name on day one.":
    "يحرص محمود على أن تكون التجربة الأولى لكل طفل مع كرة القدم ممتعة ومحفزة، ويعرفه أولياء الأمور باهتمامه الشخصي بكل لاعب منذ اليوم الأول.",
  "We don't coach football. We coach footballers — one at a time.": "نحن لا ندرّب كرة القدم فحسب، بل ندرّب كل لاعب على حدة.",
  "Confidence on the ball is built in thousands of small moments.": "الثقة بالكرة تُبنى عبر آلاف اللحظات الصغيرة.",
  "A goalkeeper's first job is to be brave. The rest we can teach.": "الشجاعة أولى صفات حارس المرمى، وكل ما عداها يمكن تعلّمه.",
  "Strong players stay on the pitch. That's where development happens.": "اللاعب القوي يبقى في الملعب، وهناك يحدث التطور.",
  "If they leave smiling, they'll come back hungry.": "الطفل الذي يغادر مستمتعاً يعود أكثر حماساً.",
};

const TRAINING: Record<string, string> = {
  // locations
  "Field A": "الملعب A",
  "Field B": "الملعب B",
  "Field C": "الملعب C",
  "Main Pitch": "الملعب الرئيسي",
  "Performance Gym": "صالة الأداء",
  // program schedule focus
  "Ball Mastery": "التحكم في الكرة",
  "Fun Games": "ألعاب ممتعة",
  Technical: "فني",
  Fitness: "لياقة",
  Tactical: "تكتيكي",
  "Strength & Conditioning": "قوة وإعداد بدني",
  "Strength & conditioning": "القوة والإعداد البدني",
  Finishing: "إنهاء الهجمة",
  "Match Prep": "تحضير للمباراة",
  Strength: "قوة",
  // team session focus
  "Ball mastery & coordination": "التحكم في الكرة والتوافق الحركي",
  "Small-sided games": "مباريات مصغّرة",
  "First touch & passing": "اللمسة الأولى والتمرير",
  "Agility & coordination": "الرشاقة والتوافق",
  "Playing out from the back": "البناء من الخلف",
  "Ball control & weak foot": "التحكم في الكرة والقدم الضعيفة",
  "Speed & agility circuits": "دوائر السرعة والرشاقة",
  "Pressing triggers in 3-3-2": "إشارات الضغط في 3-3-2",
  "Build-up patterns": "أنماط البناء",
  "Finishing in the box": "الإنهاء داخل المنطقة",
  "Opposition walkthrough": "شرح طريقة لعب المنافس",
  "Receiving on the half-turn": "الاستلام بنصف استدارة",
  "Defensive block & transitions": "التكتل الدفاعي والتحولات",
  "Power & injury prevention": "القوة الانفجارية والوقاية من الإصابات",
  "Set pieces": "الكرات الثابتة",
  "Game model principles": "مبادئ نموذج اللعب",
  "Combination play": "اللعب المركّب",
  "Strength block": "وحدة القوة",
  "Finishing & crossing": "الإنهاء والعرضيات",
  "Opposition analysis": "تحليل المنافس",
  // attendance notes
  "School exam": "امتحان مدرسي",
  "Arrived 15 min late": "تأخر 15 دقيقة",
  // positions/roles (free-text role field)
  "Inside Forward": "جناح داخلي",
  Winger: "جناح",
  "Centre Back": "قلب دفاع",
  Goalkeeper: "حارس مرمى",
  "Box-to-box Midfielder": "لاعب وسط شامل",
  "Holding Midfielder": "لاعب وسط ارتكاز",
  Striker: "مهاجم صريح",
  "Full Back": "ظهير",
  Playmaker: "صانع ألعاب",
  Forward: "مهاجم",
  Defender: "مدافع",
  "Attacking Midfielder": "لاعب وسط هجومي",
  "Central Midfielder": "لاعب وسط",
  "Centre Forward": "رأس حربة",
  "Deep-lying Playmaker": "صانع ألعاب متأخر",
};

const ASSESS: Record<string, string> = {
  "February 2026": "فبراير 2026",
  "March 2026": "مارس 2026",
  "April 2026": "أبريل 2026",
  "May 2026": "مايو 2026",
  "June 2026": "يونيو 2026",
  "July 2026": "يوليو 2026",
  "August 2026": "أغسطس 2026",
  "September 2026": "سبتمبر 2026",
  "Clear progress this month. Sharper first touch and more willing to receive under pressure.":
    "تقدم واضح هذا الشهر: لمسة أولى أدق واستعداد أكبر للاستلام تحت الضغط.",
  "Consistent month. Works hard in every session; next step is scanning before receiving.":
    "أداء ثابت هذا الشهر، والتزام واضح في كل تدريب. الخطوة التالية: مسح الملعب بصرياً قبل الاستلام.",
  "Excellent attitude. Physical gains are visible — now we want that intensity for the full session.":
    "التزام ممتاز وتحسن بدني ملحوظ. المطلوب الآن الحفاظ على الشدة نفسها طوال التدريب.",
  "Good tactical understanding emerging. Needs to communicate more with teammates.":
    "بدأ الفهم التكتيكي الجيد يظهر. يحتاج إلى مزيد من التواصل مع زملائه.",
  "Strong month in matches. Decision making in the final third has improved noticeably.":
    "شهر قوي في المباريات، مع تحسن ملحوظ في اتخاذ القرار في الثلث الأخير.",
  "Ahmed's best month since joining. His first touch now sets up his next action, and his decision making in the final third has jumped. Weak-foot passing and stamina are the next targets.":
    "أفضل شهر لأحمد منذ انضمامه. أصبحت لمسته الأولى تمهّد للحركة التالية، وتحسن اتخاذ القرار في الثلث الأخير بشكل كبير. الهدفان التاليان: التمرير بالقدم الضعيفة والتحمّل.",
  // goals
  "Improve weak foot": "تحسين القدم الضعيفة",
  "Improve passing accuracy": "تحسين دقة التمرير",
  "Improve stamina": "تحسين التحمّل",
  "Improve positioning": "تحسين التمركز",
  "Scan before receiving": "مسح الملعب قبل الاستلام",
  "Lead warm-ups with confidence": "قيادة الإحماء بثقة",
  "Win more aerial duels": "الفوز بمزيد من الكرات الهوائية",
  "Shoot early with both feet": "التسديد المبكر بالقدمين",
  "Cushion first touch on the half-turn": "إتقان اللمسة الأولى بنصف استدارة",
};

const FEEDBACK: Record<string, string> = {
  "September assessment": "تقييم سبتمبر",
  "After U12 vs ZED Academy (1–1)": "بعد مباراة U12 ضد زد (1–1)",
  "Fitness session": "تدريب لياقة",
  "After U12 vs Smouha SC (3–1)": "بعد مباراة U12 ضد سموحة (3–1)",
  "U10 Technical session": "تدريب فني U10",
  "Ahmed has shown significant improvement in his first touch and decision making. He should focus more on his weak-foot passing.":
    "أظهر أحمد تحسناً كبيراً في اللمسة الأولى واتخاذ القرار، ويحتاج إلى التركيز أكثر على التمرير بالقدم الضعيفة.",
  "Brilliant movement between the lines in the first half. When we lose the ball, I want Ahmed to be the first one pressing — he did it twice and we won the ball back both times.":
    "تحركات رائعة بين الخطوط في الشوط الأول. عند فقدان الكرة نريد أن يكون أحمد أول من يضغط، وقد فعل ذلك مرتين واستعدنا الكرة في المرتين.",
  "Sprint times are down 0.2s since July. Stamina is the next step — encourage light jogging or swimming twice a week at home.":
    "تحسن زمن العدو بمقدار 0.2 ثانية منذ يوليو. الخطوة التالية هي التحمّل، وننصح بالجري الخفيف أو السباحة مرتين أسبوعياً.",
  "Two goals and player of the match. Both finishes came from scanning early and arriving on time in the box. Proud of this one.":
    "هدفان ولقب رجل المباراة. جاء الهدفان نتيجة قراءة مبكرة للعب والوصول إلى المنطقة في التوقيت الصحيح. أداء يستحق الإشادة.",
  "Omar's left foot is a real weapon already. He's becoming more vocal in games and helping teammates — lovely to see. Let's keep working on using his right foot to stop the ball.":
    "قدم عمر اليسرى نقطة قوة واضحة منذ الآن، وأصبح أكثر تواصلاً مع زملائه خلال المباريات. سنواصل العمل على استلام الكرة بالقدم اليمنى.",
  "Scored a great goal in our end-of-session game after beating two defenders. Confidence is growing every week.":
    "سجّل هدفاً مميزاً في مباراة ختام التدريب بعد مراوغة مدافعَين، وثقته تزداد أسبوعاً بعد أسبوع.",
  "First touch": "اللمسة الأولى",
  "Decision making": "اتخاذ القرار",
  "Weak foot": "القدم الضعيفة",
  Pressing: "الضغط",
  Movement: "التحركات",
  Stamina: "التحمّل",
  Scanning: "الرؤية قبل الاستلام",
  "Left foot": "القدم اليسرى",
  Communication: "التواصل",
  Dribbling: "المراوغة",
  Confidence: "الثقة",
  "Work rate": "المجهود",
};

const MILESTONES: Record<string, string> = {
  "10 Training Sessions": "10 تدريبات",
  "Completed first 10 sessions at the academy.": "أكمل أول 10 تدريبات في الأكاديمية.",
  "First Goal": "أول هدف",
  "Scored on his competitive debut against Sporting Academy.": "سجّل في أول مباراة رسمية له أمام سبورتنج أكاديمي.",
  "Most Improved": "الأكثر تطوراً",
  "Biggest technical improvement in the U12 squad — Q2.": "أكبر تطور فني في فريق U12 — الربع الثاني.",
  "U12 Squad Selection": "الاختيار لفريق U12",
  "Selected for the U12 competitive squad.": "اختير لفريق U12 التنافسي.",
  "Tournament Champion": "بطل بطولة",
  "Alexandria Youth Championship winner.": "بطل بطولة الإسكندرية للناشئين.",
  "90% Attendance": "حضور 90%",
  "Attended over 90% of sessions in September.": "حضر أكثر من 90% من تدريبات سبتمبر.",
  "75 Training Sessions": "75 تدريباً",
  "Seventy-five sessions completed.": "أكمل خمسة وسبعين تدريباً.",
  "Completed first 10 sessions.": "أكمل أول 10 تدريبات.",
  "Tournament Participant": "مشارك في بطولة",
  "Played in the Spring Cup.": "لعب في كأس الربيع.",
  "Opened his account against Olympic Club U10.": "افتتح رصيده التهديفي ضد الأوليمبي U10.",
  "50 Training Sessions": "50 تدريباً",
  "Half-century of sessions completed.": "أكمل خمسين تدريباً.",
  "Represented the academy in tournament play.": "مثّل الأكاديمية في بطولة.",
  // journeys
  "Joined Academy": "الانضمام إلى الأكاديمية",
  "Started in the Development program after a two-session trial.": "التحق ببرنامج التطوير بعد فترة تجربة من تدريبين.",
  "First Assessment": "أول تقييم",
  "Baseline set across 14 skills. Dribbling identified as a standout strength.": "تحديد المستوى المبدئي في 14 مهارة، وبرزت المراوغة كنقطة قوة واضحة.",
  "Improved Ball Control": "تحسّن في التحكم بالكرة",
  "+11 points in ball control since February.": "+11 نقطة في التحكم بالكرة منذ فبراير.",
  "Selected for U12 Team": "الاختيار لفريق U12",
  "Promoted to the U12 competitive squad.": "تمت ترقيته إلى فريق U12 التنافسي.",
  "Won First Tournament": "أول بطولة",
  "Alexandria Youth Championship — unbeaten, 4 goals.": "بطولة الإسكندرية للناشئين — بدون هزيمة، 4 أهداف.",
  "Started alongside his brother Ahmed.": "التحق بالأكاديمية مع شقيقه أحمد.",
  "Baseline set. Natural left foot noted.": "تحديد المستوى المبدئي، مع ملاحظة تميّزه بالقدم اليسرى.",
  "Scored in the Spring Cup group stage.": "سجّل في دور المجموعات لكأس الربيع.",
  "U10 Regular": "أساسي في U10",
  "Started every U10 league match this season.": "شارك أساسياً في جميع مباريات دوري U10 هذا الموسم.",
};

const COMPETITION: Record<string, string> = {
  "Alexandria Autumn Invitational": "دورة الإسكندرية الخريفية",
  "2026 Alexandria Youth Championship": "بطولة الإسكندرية للناشئين 2026",
  "Spring Cup": "كأس الربيع",
  "Delta Summer League": "دوري الدلتا الصيفي",
  "Mediterranean Youth Cup": "كأس البحر المتوسط للناشئين",
  "Smouha Sports City, Alexandria": "مدينة سموحة الرياضية، الإسكندرية",
  "Alexandria Stadium Complex": "مجمع استاد الإسكندرية",
  "Borg El Arab Youth Centre": "مركز شباب برج العرب",
  "Tanta & Alexandria": "طنطا والإسكندرية",
  "Marsa Matrouh": "مرسى مطروح",
  Upcoming: "قادمة",
  Champions: "أبطال",
  "Runners-up": "الوصيف",
  "Semi-final": "نصف النهائي",
  "Sixteen academies from across Egypt. Our U12 and U14 squads enter as reigning regional champions.":
    "ست عشرة أكاديمية من مختلف أنحاء مصر، ويخوض فريقا U12 وU14 البطولة بصفتهما بطلَي المنطقة.",
  "Five wins from five, 14 goals scored and only 2 conceded. Ahmed Mohamed finished as joint top scorer.":
    "خمسة انتصارات في خمس مباريات، وأربعة عشر هدفاً مقابل هدفين فقط، وتقاسم أحمد محمد لقب هداف البطولة.",
  "Our U10s lifted the Spring Cup after a 2–1 final win; the U8s reached the semi-finals in their first tournament.":
    "توّج فريق U10 بكأس الربيع بعد الفوز في النهائي 2–1، وبلغ فريق U8 نصف النهائي في أول بطولة له.",
  "Eight weeks, 14 matches and a final-day title race. Second place on goal difference.":
    "ثمانية أسابيع و14 مباراة، وتنافس على اللقب حتى اليوم الأخير، وانتهت بالمركز الثاني بفارق الأهداف.",
  "Our U16 squad's first international-format tournament, reaching the last four against academies from four countries.":
    "أول بطولة بنظام دولي لفريق U16، وبلغ فيها الدور نصف النهائي أمام أكاديميات من أربع دول.",
  // trophies
  "2026 Youth Championship": "بطولة الناشئين 2026",
  "U12 Champions": "أبطال U12",
  "U10 Champions": "أبطال U10",
  "Best Academy Award": "جائزة أفضل أكاديمية",
  "Alexandria Football Federation": "منطقة الإسكندرية لكرة القدم",
  "U14 Runners-up": "وصيف U14",
  "Regional League": "دوري المنطقة",
  "U16 Champions": "أبطال U16",
  "Fair Play Award": "جائزة اللعب النظيف",
  "Youth League Season": "موسم دوري الناشئين",
  "Winter Cup": "كأس الشتاء",
  "U14 Champions": "أبطال U14",
  // matches
  "Al Ittihad Academy": "أكاديمية الاتحاد",
  "Smouha SC": "سموحة",
  "Olympic Club": "الأوليمبي",
  "ZED Academy": "أكاديمية زد",
  "Sporting Academy": "سبورتنج أكاديمي",
  "Haras El Hodood": "حرس الحدود",
  "Pharco FC U19": "فاركو تحت 19",
  "Alexandria Youth League": "دوري الإسكندرية للناشئين",
  "Mini League": "الدوري المصغّر",
  "Pre-season Friendly": "ودية تحضيرية",
  "Senior Youth Cup": "كأس الشباب",
  "Marine Mada Sports Complex · Field A": "مجمع مارين مدى الرياضي · الملعب A",
  "Marine Mada Sports Complex · Field B": "مجمع مارين مدى الرياضي · الملعب B",
  "Marine Mada Sports Complex · Main Pitch": "مجمع مارين مدى الرياضي · الملعب الرئيسي",
  "Smouha Sports City": "مدينة سموحة الرياضية",
  "Olympic Club Stadium": "استاد النادي الأوليمبي",
  "Al Ittihad Training Ground": "ملعب تدريب الاتحاد",
  "Haras El Hodood Stadium": "استاد حرس الحدود",
  "A hard-fought draw against one of the league's strongest sides. Youssef Tarek equalised just before the break after a clever reverse pass from Ahmed Mohamed.":
    "تعادل صعب أمام أحد أقوى فرق الدوري. أدرك يوسف طارق التعادل قبل نهاية الشوط الأول إثر تمريرة عكسية ذكية من أحمد محمد.",
  "A disciplined away clean sheet. Hamza Sherif made three outstanding saves and the midfield trio controlled the second half.":
    "شباك نظيفة خارج الأرض بأداء منضبط. تصدى حمزة شريف لثلاث فرص خطيرة، وسيطر ثلاثي الوسط على الشوط الثاني.",
  "A statement performance under the lights. Ahmed Mohamed scored twice and the U12s pressed Smouha into mistakes all evening.":
    "أداء قوي تحت الأضواء. سجّل أحمد محمد هدفين، وفرض فريق U12 ضغطاً متواصلاً أجبر سموحة على ارتكاب الأخطاء طوال المباراة.",
  "Two goals down to two all — Nour Eldin Samy's late free-kick earned a deserved point.":
    "عودة من التأخر بهدفين إلى التعادل 2–2، بعد ركلة حرة متأخرة من نور الدين سامي منحت الفريق نقطة مستحقة.",
  "Fast, fearless football from the U10s. Omar Mohamed's left foot did the damage twice.":
    "أداء سريع وجريء من فريق U10، وصنعت قدم عمر محمد اليسرى الفارق مرتين.",
  "A narrow defeat away from home. A lot to learn from — and plenty to be proud of in a strong second half.":
    "خسارة بفارق ضئيل خارج الأرض، حملت دروساً مفيدة وشوطاً ثانياً قوياً يُبنى عليه.",
  "A last-minute winner against a professional club's U19 side. Abdelrahman Sayed's brace sends the Elite squad into the quarter-finals.":
    "هدف فوز في الدقيقة الأخيرة أمام فريق تحت 19 لنادٍ محترف، وثنائية عبد الرحمن سيد تقود فريق النخبة إلى ربع النهائي.",
};

const NEWS: Record<string, string> = {
  "U12 crowned Alexandria Youth Champions — unbeaten": "فريق U12 بطلاً للإسكندرية للناشئين دون هزيمة",
  "Five wins from five, fourteen goals and a trophy lifted under the lights. Inside the weekend our U12s will never forget.":
    "خمسة انتصارات في خمس مباريات، وأربعة عشر هدفاً، ولقب تحقق تحت الأضواء. تفاصيل بطولة لا تُنسى لفريق U12.",
  "Our U12 squad are the 2026 Alexandria Youth Champions. Across three days at the Alexandria Stadium Complex, Karim Mostafa's side won all five matches, scored fourteen goals and conceded only two.":
    "توّج فريق U12 ببطولة الإسكندرية للناشئين 2026. وعلى مدار ثلاثة أيام في مجمع استاد الإسكندرية، فاز فريق المدرب كريم مصطفى في مبارياته الخمس، وسجّل أربعة عشر هدفاً واستقبل هدفين فقط.",
  "A squad, not a star": "فريق متكامل لا نجم واحد",
  "Nine different players found the net during the tournament — the clearest sign that the possession-based 3-3-2 the group has trained since February has become second nature.":
    "سجّل تسعة لاعبين مختلفين خلال البطولة، وهو أوضح دليل على أن أسلوب 3-3-2 القائم على الاستحواذ، الذي يتدرب عليه الفريق منذ فبراير، أصبح جزءاً أصيلاً من أدائه.",
  "I told the boys before the final: enjoy it, you've already done the work. They played with freedom and with each other. That's what I'm proudest of. — Karim Mostafa":
    "قلت للاعبين قبل النهائي: استمتعوا، فقد أديتم ما عليكم. لعبوا بحرية ومن أجل بعضهم البعض، وهذا أكثر ما أفخر به. — كريم مصطفى",
  "Ahmed Mohamed finished as joint top scorer with four goals, while goalkeeper Hamza Sherif kept three clean sheets.":
    "تقاسم أحمد محمد لقب هداف البطولة بأربعة أهداف، وحافظ الحارس حمزة شريف على نظافة شباكه في ثلاث مباريات.",
  "What's next": "المرحلة المقبلة",
  "The squad returns to league action against Olympic Club before heading into the Alexandria Autumn Invitational in late October.":
    "يعود الفريق إلى منافسات الدوري بمواجهة الأوليمبي، قبل المشاركة في دورة الإسكندرية الخريفية أواخر أكتوبر.",
  "Last-minute winner sends U18 into the Senior Youth Cup quarter-finals": "هدف في الدقيقة الأخيرة يقود U18 إلى ربع نهائي كأس الشباب",
  "Abdelrahman Sayed's 89th-minute header completed a brace against Pharco FC's U19 side.":
    "رأسية عبد الرحمن سيد في الدقيقة 89 أكملت ثنائيته أمام فاركو تحت 19.",
  "The Elite squad produced their most complete performance of the season to beat a professional club's U19 side 3–2 under the Main Pitch floodlights.":
    "قدّم فريق النخبة أكمل أداء له هذا الموسم، وفاز على فريق تحت 19 لنادٍ محترف بنتيجة 3–2 تحت أضواء الملعب الرئيسي.",
  "Abdelrahman Sayed opened the scoring with a near-post finish, Khaled Ramy restored the lead from the edge of the box, and Sayed rose highest at the back post to win it at the death.":
    "افتتح عبد الرحمن سيد التسجيل عند القائم القريب، وأعاد خالد رامي التقدم من حدود المنطقة، ثم ارتقى سيد عند القائم البعيد ليحسم المباراة في اللحظات الأخيرة.",
  "This is exactly the level we want our Elite players exposed to. They belonged on that pitch. — Ahmed Hassan":
    "هذا هو المستوى الذي نريد للاعبي النخبة الاحتكاك به، وقد أثبتوا أنهم أهل له. — أحمد حسن",
  "New Performance Gym opens for Advanced & Elite squads": "افتتاح صالة الأداء الجديدة لفرق المتقدم والنخبة",
  "A dedicated strength & conditioning space designed around safe, age-appropriate youth athletic development.":
    "مساحة مخصصة للقوة والإعداد البدني، صُممت لتطوير رياضي آمن يناسب أعمار الناشئين.",
  "The new Performance Gym is now open for U14, U16 and U18 players. The space was designed with our S&C coach Omar Fathy around movement quality first — load second.":
    "افتُتحت صالة الأداء الجديدة للاعبي U14 وU16 وU18، وقد صُممت بالتعاون مع مدرب الإعداد البدني عمر فتحي على مبدأ جودة الحركة أولاً ثم الأحمال.",
  "Built for growing athletes": "مصممة لرياضيين في مرحلة النمو",
  "Every program is individualised and monitored, with particular care around growth spurts. Parents can follow progress in the physical pillar of the monthly assessment.":
    "لكل لاعب برنامج فردي تتم متابعته، مع عناية خاصة بفترات النمو السريع. ويمكن لأولياء الأمور متابعة التطور في الجانب البدني من التقييم الشهري.",
  "From trialist to champion: Ahmed Mohamed's first nine months": "من الاختبار إلى البطولة: الأشهر التسعة الأولى لأحمد محمد",
  "A look inside the development data behind one of the fastest progressions our U12 coaches have seen.":
    "نظرة على بيانات التطور وراء واحدة من أسرع مسيرات التقدم التي شهدها مدربو U12.",
  "When Ahmed joined in January, his dribbling stood out immediately. Nine months and eight assessments later, his ball control has risen by more than twenty points.":
    "عندما انضم أحمد في يناير، لفتت مراوغته الأنظار منذ اليوم الأول. وبعد تسعة أشهر وثمانية تقييمات، ارتفع مستوى تحكمه في الكرة بأكثر من عشرين نقطة.",
  "Shared with permission from Ahmed's family, his journey shows exactly how our development platform connects coaches, players and parents around clear, measurable goals.":
    "تُنشر هذه القصة بإذن من أسرة أحمد، وتوضح كيف تربط منصة التطوير لدينا المدربين واللاعبين وأولياء الأمور حول أهداف واضحة وقابلة للقياس.",
  "Autumn Invitational: U12 & U14 squads announced": "الدورة الخريفية: إعلان قائمتي U12 و U14",
  "Sixteen academies, three days, one trophy. Squad lists and travel details for parents.": "ست عشرة أكاديمية وثلاثة أيام من المنافسة. القوائم وتفاصيل السفر لأولياء الأمور.",
  "Our U12 and U14 squads will compete in the Alexandria Autumn Invitational from 23–25 October at Smouha Sports City.":
    "يشارك فريقا U12 وU14 في دورة الإسكندرية الخريفية من 23 إلى 25 أكتوبر في مدينة سموحة الرياضية.",
  "Parents of selected players will find the full schedule in the Parent Portal. Transport leaves the academy at 7:30 AM on each matchday.":
    "يجد أولياء أمور اللاعبين المختارين الجدول الكامل في بوابة أولياء الأمور، وتنطلق الحافلة من الأكاديمية في السابعة والنصف صباحاً في كل يوم مباراة.",
  "Parents' Open Day — 16 October": "اليوم المفتوح لأولياء الأمور — 16 أكتوبر",
  "Watch a full session, meet the coaches and see how our assessments work.": "شاهد تدريباً كاملاً، والتقِ بالمدربين، وتعرّف على آلية التقييم.",
  "Join us on Friday 16 October for an open training morning. Coaches will walk parents through how sessions are planned and how monthly assessments are built.":
    "ندعوكم يوم الجمعة 16 أكتوبر لحضور صباح تدريبي مفتوح، يشرح فيه المدربون لأولياء الأمور كيفية تخطيط التدريبات وإعداد التقييمات الشهرية.",
};

const MEDIA: Record<string, string> = {
  "Speed & finishing circuit": "دائرة السرعة والإنهاء",
  "Tournament day squad": "الفريق يوم البطولة",
  "Chasing the second ball": "الصراع على الكرة الثانية",
  "Matchday atmosphere": "أجواء يوم المباراة",
  "Half-time team talk": "توجيهات المدرب بين الشوطين",
  "Strength block — U14": "وحدة القوة — U14",
  "One-on-one": "واحد ضد واحد",
  "Awaiting kick-off": "في انتظار صافرة البداية",
  "Dressing room, before the final": "غرفة الملابس قبل النهائي",
  "Tactics classroom": "محاضرة التكتيك",
  "Ball mastery indoors": "التحكم في الكرة في الصالة",
  "Summer camp trip": "رحلة المعسكر الصيفي",
  "Elite squad under pressure": "فريق النخبة تحت الضغط",
  "Eyes on the drill": "تركيز على التمرين",
  "Core & mobility": "عضلات الجذع والمرونة",
  "The stand at sunset": "المدرج وقت الغروب",
  "Ahmed — finishing session": "أحمد — تدريب إنهاء",
  "Ahmed vs ZED Academy": "أحمد ضد زد",
  "U12 vs Smouha — 3–1": "U12 ضد سموحة — 3–1",
  "Match highlights — U12 vs Smouha": "ملخص المباراة — U12 ضد سموحة",
  "Champions — team photo": "الأبطال — صورة الفريق",
  "Agility testing — September": "اختبار الرشاقة — سبتمبر",
  "Omar — footwork drill": "عمر — تمرين حركة القدمين",
  "U10 warm-up routine": "إحماء U10",
  "U10 matchday bench": "دكة U10 يوم المباراة",
  "Mostafa — striker unit": "مصطفى — وحدة المهاجمين",
};

const NOTIFS: Record<string, string> = {
  "Training tomorrow at 6 PM": "تدريب غداً الساعة 6 م",
  "U12 Technical session · Field A · Bring both boots — we'll be on grass.": "تدريب فني U12 · الملعب A · يرجى إحضار الحذاءين، فالتدريب على النجيل الطبيعي.",
  "New assessment available": "تقييم جديد متاح",
  "Ahmed's September assessment has been published. Technical +6, Tactical +8.": "نُشر تقييم أحمد لشهر سبتمبر: الفني +6، التكتيكي +8.",
  "Coach added new feedback": "المدرب أضاف ملاحظة جديدة",
  "Karim Mostafa left feedback on Ahmed's September assessment.": "أضاف كريم مصطفى ملاحظة على تقييم أحمد لشهر سبتمبر.",
  "Match schedule changed": "تغيير موعد المباراة",
  "U12 vs Al Ittihad moves to Saturday 10 Oct at 4:00 PM (was 6:00 PM).": "تم نقل مباراة U12 ضد الاتحاد إلى السبت 10 أكتوبر الساعة 4:00 م بدلاً من 6:00 م.",
  "Omar's September assessment has been published.": "نُشر تقييم عمر لشهر سبتمبر.",
  "New photos from Saturday": "صور جديدة من السبت",
  "12 new photos from U12 vs ZED Academy are in Ahmed's media.": "أُضيفت 12 صورة جديدة من مباراة U12 ضد زد إلى صور أحمد.",
  "Academy closed on 6 October": "الأكاديمية مغلقة يوم 6 أكتوبر",
  "No sessions on Tuesday 6 October (Armed Forces Day). Sessions resume Wednesday.": "لا توجد تدريبات يوم الثلاثاء 6 أكتوبر (عيد القوات المسلحة)، وتُستأنف التدريبات يوم الأربعاء.",
  "Watch a full session and meet the coaching staff. Register your attendance at reception.": "شاهد تدريباً كاملاً والتقِ بالجهاز الفني. يرجى تسجيل الحضور في الاستقبال.",
  "Session moved: Monday Fitness": "تغيير موعد: تدريب اللياقة يوم الاثنين",
  "Monday's U12 fitness session moves from 6 PM to 7 PM on Field B.": "تم نقل تدريب اللياقة لفريق U12 يوم الاثنين من 6 م إلى 7 م على الملعب B.",
  "Result: U10 4–0 Sporting Academy": "النتيجة: U10 4–0 سبورتنج أكاديمي",
  "Omar scored twice and was named player of the match!": "سجّل عمر هدفين واختير رجل المباراة.",
  // calendar
  "Academy closed — Armed Forces Day": "الأكاديمية مغلقة — عيد القوات المسلحة",
  "Parents' Open Day": "اليوم المفتوح لأولياء الأمور",
  "Watch a full session and meet the coaches.": "شاهد تدريباً كاملاً والتقِ بالمدربين.",
  // applications
  "School team": "فريق المدرسة",
  None: "لا يوجد",
  "Sporting Club U14": "نادي سبورتنج U14",
  "Alexandria SC": "نادي الإسكندرية",
  "Requested weekday mornings only — not available.": "طلب مواعيد صباحية في أيام الأسبوع فقط، وهي غير متاحة حالياً.",
  Father: "الأب",
  Mother: "الأم",
  Guardian: "ولي الأمر",
  "Saturday 6:00 PM": "السبت 6:00 م",
  "Sunday 5:00 PM": "الأحد 5:00 م",
  "Sunday 7:00 PM": "الأحد 7:00 م",
  "Wednesday 6:00 PM": "الأربعاء 6:00 م",
};

export const AR: Record<string, string> = {
  ...NAMES,
  ...PEOPLE,
  ...BRAND,
  ...PROGRAMS,
  ...COACHES,
  ...TRAINING,
  ...ASSESS,
  ...FEEDBACK,
  ...MILESTONES,
  ...COMPETITION,
  ...NEWS,
  ...MEDIA,
  ...NOTIFS,
};

/* Generated content: full names and the templated feedback written for every player */
const arName = (s: string) => s.split(" ").map((w) => NAMES[w] ?? w).join(" ");
for (const p of players) {
  const full = `${p.firstName} ${p.lastName}`;
  AR[full] ??= `${NAMES[p.firstName] ?? p.firstName} ${NAMES[p.lastName] ?? p.lastName}`;
  AR[`${p.firstName} ${p.lastName.charAt(0)}.`] = `${NAMES[p.firstName] ?? p.firstName} ${(NAMES[p.lastName] ?? p.lastName).charAt(0)}.`;
}
for (const p of players) {
  const coach = coaches.find((c) => c.id === p.coachIds[0])!;
  const coachFirst = coach.name.split(" ")[0];
  const en = `${p.firstName} had a solid month. ${coachFirst} would like to see more communication on the pitch and consistent effort in the final 15 minutes of sessions.`;
  AR[en] = `قدّم ${arName(p.firstName)} شهراً جيداً. ويتطلع المدرب ${arName(PEOPLE[coach.name]?.split(" ")[0] ?? coachFirst)} إلى مزيد من التواصل داخل الملعب وجهد ثابت في آخر 15 دقيقة من التدريب.`;
}
