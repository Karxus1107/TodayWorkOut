// 內建動作庫與內建課表（一週 2–6 練，以一週 4 練為基底）（由 iOS 版 ExerciseCatalog.swift 轉出）
// 欄位：[key, 中文名, 英文名, 主要部位, 次要部位, 器材, 步驟[], 常見錯誤[]]
export const CATALOG = [["bench","槓鈴臥推","Bench Press","胸","三頭・前三角","槓鈴",["躺平後雙腳踩穩，肩胛骨後收下壓","握距略寬於肩，槓鈴下放到胸口中下緣","吐氣把槓推回肩膀正上方"],
["屁股離開椅面","手肘過度外開，肩膀前側不舒服"]],
["incline_db_press","上斜啞鈴臥推","Incline Dumbbell Press","胸","上胸・前三角","啞鈴",["椅背調 30–45 度，啞鈴放在胸口兩側","肩胛後收，往上推到兩顆啞鈴靠近","慢慢下放到上胸兩側"],
["椅背太高，變成肩推"]],
["incline_chest_press","上斜胸推","Incline Chest Press","胸","上胸・三頭","機械",["調整座椅讓握把對齊上胸","背貼椅背、肩胛後收","推出到手臂接近伸直再控制回來"],
["推到底時聳肩"]],
["cable_fly","繩索夾胸","Cable Fly","胸","前三角","繩索",["滑輪調到肩高，跨步站穩、身體微前傾","手肘微彎，像抱大樹一樣往前合","感覺胸肌伸展後慢慢打開"],
["手肘彎曲角度一直變，變成推的動作"]],
["db_bench","啞鈴臥推","Dumbbell Bench Press","胸","三頭・前三角","啞鈴",["平躺，啞鈴在胸口兩側","推起到手臂伸直、啞鈴靠近","下放到感覺胸部伸展"],
["下放太快、反彈推起"]],
["incline_bench","上斜槓鈴臥推","Incline Bench Press","胸","上胸・前三角","槓鈴",["椅背 30 度，肩胛後收","槓鈴下放到鎖骨下方","垂直往上推"],
["腰部過度拱起"]],
["decline_bench","下斜臥推","Decline Bench Press","胸","下胸・三頭","槓鈴",["雙腳勾好固定","槓鈴下放到下胸","推回起始位置"],
["沒固定好腳就開始"]],
["chest_press","坐姿胸推","Machine Chest Press","胸","三頭","機械",["握把對齊胸口中段","背貼椅背往前推","控制速度回到胸前"],
["座椅太低，推的位置變成肩膀"]],
["pec_deck","蝴蝶機夾胸","Pec Deck","胸","","機械",["手臂放在擋板或握把上，手肘微彎","往中間合起並停一下","慢慢打開到胸部伸展"],
["打開太多，肩膀前側拉傷"]],
["db_fly","啞鈴飛鳥","Dumbbell Fly","胸","","啞鈴",["平躺，啞鈴在胸口上方，手肘微彎","以弧線往兩側打開","用胸肌把啞鈴合回來"],
["重量太重，手肘越彎越多"]],
["low_cable_fly","低位繩索夾胸","Low-to-High Cable Fly","胸","上胸","繩索",["滑輪調到最低，握把在身體兩側","由下往上斜向合到臉前","控制回到起點"],
["用聳肩代替胸部發力"]],
["push_up","伏地挺身","Push-Up","胸","三頭・核心","自體重",["雙手略寬於肩，身體一直線","胸口下降接近地面","推回起點"],
["腰往下塌","只做半程"]],
["incline_push_up","上斜伏地挺身","Incline Push-Up","胸","三頭","自體重",["雙手撐在椅子或檯面上","身體保持一直線下降","推回起點"],
["屁股翹高"]],
["dips","雙槓撐體","Dips","胸","三頭・前三角","自體重",["撐在雙槓上，身體微前傾","下降到上臂與地面平行","推回到手臂伸直"],
["下降太深，肩膀不適"]],
["db_pullover","啞鈴仰臥拉舉","Dumbbell Pullover","胸","背闊肌","啞鈴",["上背橫躺在椅上，雙手捧一顆啞鈴","手肘微彎往頭後方下放","拉回到胸口上方"],
["腰部拱起代償"]],
["smith_bench","史密斯臥推","Smith Machine Bench Press","胸","三頭","機械",["槓的位置對準胸口中下緣","肩胛後收下壓","推起後控制下放"],
["椅子位置放錯，槓落在脖子附近"]],
["decline_chest_press","下斜胸推","Decline Chest Press","胸","下胸・三頭","機械",["椅背往後調斜，座椅調到握把對齊下胸","背貼椅背、肩胛後收，手肘往前下方推","推到手臂接近伸直，再慢慢回到胸前"],
["推的時候聳肩","握把太高，變成一般的坐姿胸推"]],
["lat_pulldown","滑輪下拉","Lat Pulldown","背","二頭","繩索",["握距略寬於肩，大腿固定","胸口挺起，把槓拉到鎖骨","控制回到手臂伸直"],
["身體後仰太多","用手臂硬拉"]],
["chest_supported_row","胸靠式划船","Chest-Supported Row","背","中背・後三角","機械",["趴在斜墊上，胸口貼緊，雙腳踩穩","手肘往後上方拉，夾緊肩胛","慢慢放下，直到手臂伸直"],
["胸口離開靠墊借力","抬頭仰脖子"]],
["single_arm_pulldown","單手繩索下拉","Single-Arm Cable Pulldown","背","背闊肌","繩索",["單手握把，身體略側向滑輪","手肘往腰側拉","感覺背闊肌伸展再回去"],
["身體旋轉代償"]],
["seated_cable_row","坐姿繩索划船","Seated Cable Row","背","中背・二頭","繩索",["坐穩、膝蓋微彎，背部挺直","把握把拉到肚臍","肩胛先放鬆再伸直手臂"],
["身體前後大幅擺動"]],
["cable_row","繩索划船","Cable Row","背","中背・二頭","繩索",["面對滑輪站穩或坐穩","手肘貼近身體往後拉","控制回到起點"],
["聳肩拉"]],
["pull_up","引體向上 / 輔助引體","Pull-Ups / Assisted Pull-Ups","背","二頭","自體重",["正手握槓，略寬於肩","胸口往槓靠近，拉到下巴過槓","慢慢下降到手臂伸直"],
["用擺盪借力","只做半程"]],
["barbell_row","槓鈴划船","Barbell Row","背","中背・後三角","槓鈴",["髖關節前傾約 45 度，背部打直","把槓拉到下腹","控制下放"],
["圓背","身體越站越直"]],
["db_row","單臂啞鈴划船","One-Arm Dumbbell Row","背","背闊肌","啞鈴",["一手一膝撐在椅上","啞鈴往髖部方向拉","放下時讓背部伸展"],
["身體轉開借力"]],
["deadlift","硬舉","Deadlift","背","臀・腿後側","槓鈴",["槓在腳掌中間，握槓後背打直","腳推地把槓沿著腿拉起","站直後以髖關節後推放下"],
["圓背拉起","槓離身體太遠"]],
["t_bar_row","T 槓划船","T-Bar Row","背","中背","槓鈴",["跨站在槓兩側，上身前傾","把握把拉向胸口下緣","控制下放"],
["膝蓋與上身一起起伏"]],
["neutral_pulldown","對握滑輪下拉","Neutral-Grip Lat Pulldown","背","二頭","繩索",["換上對握把手，掌心相對，大腿固定","挺胸、肩膀先往下沉，手肘往口袋方向拉","把手拉到上胸附近停一下，慢慢回到手臂伸直"],
["身體後仰借力","只用手臂硬拉"]],
["straight_arm_pulldown","直臂下拉","Straight-Arm Pulldown","背","背闊肌","繩索",["面向高位滑輪，手臂微彎","以肩膀為軸把槓壓到大腿","慢慢回到頭前方"],
["手肘彎曲變成三頭下壓"]],
["machine_row","坐姿划船機","Machine Row","背","中背","機械",["坐直，胸口貼住直立的靠墊，握把與胸同高","手肘貼近身體，水平往後拉並夾緊肩胛","慢慢回到手臂伸直"],
["聳肩"]],
["wide_pulldown_machine","寬握下拉機","Wide Pulldown Machine","背","二頭・後三角","機械",["面向機器坐好，調整座椅，讓大腿卡在靠墊下","雙手寬握把手，挺胸，肩膀先往下沉","手肘往身體兩側下方拉，把手拉到下巴附近","慢慢往上回到手臂伸直，讓背闊肌伸展"],
["聳肩，用手臂硬拉","身體後仰借力"]],
["high_row","高位划船機","High Row Machine","背","中背・後三角","機械",["面向機器坐好，大腿卡在靠墊下，握住頭部前上方的把手","挺胸，手肘往斜下後方拉，夾緊肩胛","把手靠近上胸時停一下，再慢慢往前上方伸直手臂"],
["身體大幅後仰","拉的時候聳肩"]],
["low_row","低位划船機","Low Row Machine","背","中背・二頭","機械",["坐好，胸口貼住靠墊，調整座椅，讓把手在身體前下方","正手握住把手，挺胸，肩膀往下沉","手肘貼近身體，往後拉到腰側，夾緊肩胛","慢慢往前下方伸直手臂，讓背闊肌伸展"],
["胸口離開靠墊借力","拉的時候聳肩"]],
["underhand_pulldown","反手滑輪下拉","Underhand Lat Pulldown","背","二頭","繩索",["掌心朝自己握槓，與肩同寬，大腿固定","挺胸、肩膀先往下沉，手肘貼近身體往下拉","把槓拉到上胸附近停一下，慢慢回到手臂伸直"],
["只用二頭硬拉","身體後仰借力"]],
["wide_cable_row","寬握坐姿划船","Wide-Grip Seated Cable Row","背","中背・後三角","繩索",["換上長橫桿，正手握、比肩膀寬，膝蓋微彎，背部挺直","手肘往外打開，把橫桿拉到胸口下緣，夾緊肩胛","慢慢伸直手臂，讓肩胛往前放鬆"],
["手肘夾太緊，變成窄握划船","身體前後大幅擺動"]],
["inverted_row","反向划船","Inverted Row","背","二頭・後三角","自體重",["在低槓或桌下仰躺握住","身體一直線把胸口拉向槓","慢慢放下"],
["屁股下垂"]],
["chin_up","反手引體向上","Chin-Up","背","二頭","自體重",["反手握槓，與肩同寬","拉到下巴過槓","控制下降"],
["用腿擺盪"]],
["back_extension","背伸展","Back Extension","背","下背・臀","自體重",["髖部靠在墊子邊緣","上身下彎後抬起成一直線","頂端不要過度後仰"],
["抬太高，下背過度伸展"]],
["db_shrug","啞鈴聳肩","Dumbbell Shrug","背","斜方肌","啞鈴",["雙手拿啞鈴站直","肩膀垂直往耳朵方向聳起","停一下再放下"],
["肩膀繞圈轉動"]],
["shoulder_press","肩推","Shoulder Press","肩","前三角・三頭","機械",["座椅調到握把與肩同高，背貼緊椅背","手肘在握把正下方，往上推到手臂接近伸直","慢慢放回耳朵高度，肩膀全程出力"],
["腰部拱起","座椅太低，起點握把高過肩膀","手肘太往後"]],
["machine_lateral_raise","機械側平舉","Machine Lateral Raise","肩","中三角","機械",["座椅調到肩膀對齊機器轉軸，手臂外側貼住靠墊","用手肘往外推，抬到肩膀高度","慢慢放下，配重片碰到底之前就再往上"],
["聳肩","座椅太低，肩膀沒對齊轉軸","抬得太高"]],
["arnold_press","阿諾肩推","Arnold Press","肩","前三角","啞鈴",["坐穩靠好椅背，啞鈴在胸前、掌心朝自己","手肘往兩側打開，邊推邊把手掌轉向前方","反向轉回，慢慢放到胸前再推下一下"],
["下放太淺，只做上半段","腰部拱起","啞鈴往前飄，轉動太快失去控制"]],
["reverse_pec_deck","反向飛鳥機","Reverse Pec Deck","肩","後三角・上背","機械",["面向機器坐，胸口貼緊靠墊，握把與肩同高","手肘微彎、角度固定，往兩側畫大弧打開","打開到與身體同一平面就停，慢慢回到前方"],
["用上背夾肩胛代替後三角","手肘越彎越多，變成划船","聳肩"]],
["seated_lateral_raise","坐姿啞鈴側平舉","Seated Dumbbell Lateral Raise","肩","中三角","啞鈴",["坐穩，背貼椅背，啞鈴在身體兩側","手肘微彎，由手肘帶動往兩側抬到肩高","慢慢放下，不要完全放鬆"],
["聳肩","身體前後晃動借力","手腕高過手肘"]],
["db_shoulder_press","啞鈴肩推","Dumbbell Shoulder Press","肩","三頭","啞鈴",["椅背略往後倒，啞鈴在耳朵兩側","垂直往上推到手臂接近伸直，啞鈴不要往中間靠","控制下放到耳朵高度"],
["下放太淺","啞鈴往中間靠攏，肩膀沒出到力","手肘太往後"]],
["lateral_raise","側平舉","Lateral Raises","肩","中三角","啞鈴",["站直，啞鈴在身體兩側","手肘微彎往兩側抬到肩高","慢慢放下"],
["聳肩","身體擺盪甩上去"]],
["rear_delt_cable_fly","後三角繩索飛鳥","Rear Delt Cable Fly","肩","後三角","繩索",["兩條繩索交叉握住，滑輪在肩高","手臂往兩側後方拉開","慢慢回到交叉"],
["重量太重，身體後仰"]],
["ohp","槓鈴肩推","Overhead Press","肩","三頭・上胸","槓鈴",["站姿握槓於鎖骨前","臀腹收緊把槓推過頭","頭往前穿過，槓在頭頂正上方"],
["腰過度後仰"]],
["cable_lateral_raise","繩索側平舉","Cable Lateral Raise","肩","中三角","繩索",["滑輪在最低，用遠側手握把","往外側抬到肩高","慢慢放回"],
["身體傾斜借力"]],
["front_raise","前平舉","Front Raise","肩","前三角","啞鈴",["啞鈴在大腿前","手臂微彎往前抬到肩高","控制放下"],
["身體後仰甩上去"]],
["face_pull","臉拉","Face Pull","肩","後三角・上背","繩索",["繩索調到臉高","往臉的方向拉並把手往外分開","控制回去"],
["手肘太低變成划船"]],
["db_rear_delt_fly","俯身啞鈴飛鳥","Bent-Over Dumbbell Fly","肩","後三角","啞鈴",["上身前傾，啞鈴自然下垂","手臂往兩側打開","慢慢放下"],
["上身越抬越高"]],
["upright_row","直立划船","Upright Row","肩","斜方肌","槓鈴",["握距與肩同寬","手肘帶動往上拉到胸口高度","控制放下"],
["拉太高造成肩膀夾擠"]],
["pike_push_up","屈體伏地挺身","Pike Push-Up","肩","三頭","自體重",["身體折成倒 V 字","頭往地面下降","推回起點"],
["變成一般伏地挺身"]],
["hack_squat","哈克深蹲","Hack Squat","腿","股四頭・臀","機械",["背貼靠墊，雙腳與肩同寬","膝蓋往腳尖方向蹲下","腳掌推起回到站姿"],
["膝蓋內夾","蹲太淺"]],
["rdl","羅馬尼亞硬舉","Romanian Deadlift","腿","腿後側・臀","槓鈴",["握槓站直，膝蓋微彎","髖往後推、槓沿著大腿下滑","感覺腿後側伸展後站起"],
["圓背","蹲下去變成深蹲"]],
["leg_press","腿推","Leg Press","腿","股四頭・臀","機械",["背與臀貼緊椅背","放下到膝蓋約 90 度","推起但不要鎖死膝蓋"],
["屁股離開座椅"]],
["seated_leg_curl","坐姿腿彎舉","Seated Leg Curl","腿","腿後側","機械",["膝蓋對齊機器轉軸","把墊子往下勾到底","慢慢回到伸直"],
["回程太快"]],
["hip_thrust","臀推","Hip Thrust","腿","臀","槓鈴",["上背靠椅子，槓鈴放在髖部","腳推地把髖部頂高到一直線","頂端夾緊臀部再放下"],
["用下背拱起代替臀部"]],
["leg_extension","腿伸展","Leg Extension","腿","股四頭","機械",["膝蓋對齊轉軸，墊子在腳踝前","把腿伸直並停一下","控制放下"],
["甩腿借力"]],
["standing_calf_raise","站姿提踵","Standing Calf Raise","腿","小腿","機械",["前腳掌踩在踏板邊緣","踮到最高停一下","腳跟下沉到底"],
["幅度太小、彈震"]],
["back_squat","槓鈴深蹲","Back Squat","腿","股四頭・臀","槓鈴",["槓放在上背，腳與肩同寬","吸氣收緊核心蹲下","蹲到大腿約平行後站起"],
["膝蓋內夾","腳跟離地"]],
["front_squat","前蹲舉","Front Squat","腿","股四頭・核心","槓鈴",["槓放在肩膀前側，手肘抬高","上身直立往下蹲","站起時手肘維持高度"],
["手肘掉下來導致槓往前滑"]],
["goblet_squat","高腳杯深蹲","Goblet Squat","腿","股四頭・臀","啞鈴",["雙手捧啞鈴在胸前","往下蹲，手肘在膝蓋內側","站起回到起點"],
["上身前傾太多"]],
["bulgarian_split_squat","保加利亞分腿蹲","Bulgarian Split Squat","腿","臀・股四頭","啞鈴",["後腳放在椅子上","前腳膝蓋彎曲往下蹲","前腳推地站起"],
["前腳離椅子太近"]],
["walking_lunge","啞鈴弓箭步","Dumbbell Walking Lunge","腿","臀・股四頭","啞鈴",["雙手拿啞鈴往前跨步","後膝接近地面","前腳推起換腳前進"],
["步伐太小，膝蓋超前過多"]],
["lying_leg_curl","俯臥腿彎舉","Lying Leg Curl","腿","腿後側","機械",["趴在機器上，墊子在腳踝後","把腳往臀部方向勾","慢慢放回"],
["屁股翹起"]],
["db_rdl","啞鈴羅馬尼亞硬舉","Dumbbell Romanian Deadlift","腿","腿後側・臀","啞鈴",["雙手拿啞鈴站直","髖往後推、啞鈴沿腿下滑","腿後側伸展後站起"],
["圓背"]],
["seated_calf_raise","坐姿提踵","Seated Calf Raise","腿","小腿","機械",["坐下、墊子壓在膝蓋上","前腳掌推起到最高","慢慢下沉"],
["彈震借力"]],
["hip_abduction","髖外展機","Hip Abduction","腿","臀中肌","機械",["坐好、墊子在膝蓋外側","雙腿往外推開","控制合回"],
["回程太快"]],
["glute_bridge","臀橋","Glute Bridge","腿","臀","自體重",["仰躺屈膝，腳踩地","臀部往上頂到身體一直線","夾緊後放下"],
["用腰抬起"]],
["bw_squat","徒手深蹲","Bodyweight Squat","腿","股四頭・臀","自體重",["雙腳與肩同寬","往後坐下蹲","站起回到起點"],
["膝蓋內夾"]],
["step_up","登階","Dumbbell Step-Up","腿","臀・股四頭","啞鈴",["一腳踩上箱子或椅子","前腳推起站上去","控制下來換腳"],
["用後腳蹬地借力"]],
["smith_squat","史密斯深蹲","Smith Machine Squat","腿","股四頭・臀","機械",["槓在上背，腳略往前站","往下蹲到大腿平行","推起站直"],
["腳站太後面，膝蓋壓力大"]],
["single_leg_calf_raise","單腳提踵","Single-Leg Calf Raise","腿","小腿","自體重",["單腳站在台階邊緣","踮到最高","腳跟下沉到底"],
["身體晃動"]],
["cable_kickback","繩索後踢腿","Cable Glute Kickback","腿","臀","繩索",["腳踝綁帶扣在低位滑輪","腿往後上方踢","控制回來"],
["腰部過度後拱"]],
["triceps_pushdown","靠背三頭下壓","Back-Supported Triceps Push-Down","三頭","外側頭","繩索",["滑輪調到最高，背對機器站，背和臀部靠穩立柱，雙腳往前踩一步","上臂貼在身體兩側不動，前臂往上回到最高，感覺三頭拉長","往前下方壓到手臂完全伸直，停一下，再慢慢放回去"],
["背離開立柱，用體重往下壓","上臂跟著繩子往上跑"]],
["overhead_triceps_ext","過頭三頭伸展","Overhead Triceps Extension","三頭","長頭","繩索",["滑輪調到比頭高，背對機器，雙腳前後站，身體往前傾","上臂舉到耳朵旁固定，手肘朝前，雙手往後放到底，讓三頭拉長","往前伸直手臂，再慢慢彎回頭後，全程不要讓重量放鬆"],
["手肘往外打開","肩膀沒有固定，上臂跟著晃"]],
["single_arm_pushdown","單手繩索三頭下壓","Single-Arm Cable Push-Down","三頭","外側頭","繩索",["滑輪調到最高，不裝握把，直接握住纜線末端的扣環，另一手扶穩機器","上臂貼緊身側，肩膀固定，往同側口袋的方向壓到手臂伸直","底部夾緊三頭停一下，再慢慢回到起點，左右次數一樣"],
["身體轉動或擺動借力","手肘往前跑，肩膀跟著往前轉"]],
["cross_cable_pushdown","交叉繩索三頭下壓","Cross-Cable Triceps Push-Down","三頭","外側頭","繩索",["兩邊滑輪調到高處，站在正中間，右手握左邊的纜線、左手握右邊的，不用裝握把","上臂貼近身側固定，往兩側下方伸直，讓前臂和纜線成一直線","伸直後停一下，再慢慢彎回胸前，上臂不要動"],
["手肘往外抬高","聳肩，用身體往下壓"]],
["straight_bar_pushdown","直槓三頭下壓","Straight-Bar Push-Down","三頭","","繩索",["高位滑輪換上直槓，正手握住","手肘夾緊身體兩側，往下壓到手臂伸直","底部夾緊三頭，慢慢回到 90 度"],
["手肘離開身體","回程太快，沒有控制"]],
["incline_db_curl","上斜啞鈴彎舉","Incline Dumbbell Curl","二頭","長頭","啞鈴",["椅背調 45–60 度，背靠穩，手臂自然垂在身體後方","上臂垂直不動，掌心朝上彎舉到頂端","慢慢放到手臂伸直，感覺二頭被拉長"],
["手肘往前帶","椅背太直，二頭拉不開"]],
["preacher_curl","牧師椅彎舉","Preacher Curl","二頭","短頭","機械",["腋下和上臂貼緊斜墊","彎舉到頂端夾緊停一下","慢慢放到接近伸直"],
["底部完全放鬆彈起"]],
["cable_curl","繩索二頭彎舉","Cable Biceps Curl","二頭","長頭","繩索",["滑輪在最低，雙手窄握短槓，比肩膀窄一點","手肘貼在身體兩側不動，只彎前臂，到二頭夾緊停一下","慢慢放到手臂伸直"],
["手肘往前抬，把手拉到臉前","身體後仰","握太寬"]],
["incline_pad_curl","斜板單手彎舉","Single-Arm Incline Bench Preacher Curl","二頭","短頭","啞鈴",["站在斜椅背後，腋下靠住椅背上緣，上臂整段貼在椅背上","掌心朝上彎舉到頂端夾緊停一下","慢慢放到接近伸直，左右次數一樣"],
["上臂離開椅背","聳肩借力","只放到一半"]],
["high_cable_curl","高位繩索彎舉","High Cable Curl","二頭","短頭","繩索",["兩邊滑輪調到約肩膀高，站在正中間，雙手各握一個把手","上臂往兩側打開，約與肩同高，掌心朝上","手肘不動，把手往耳朵方向彎，夾緊停一下再慢慢伸直"],
["手肘往下掉","手肘往前帶","聳肩"]],
["cable_triceps_ext","繩索三頭伸展","Cable Triceps Extension","三頭","","繩索",["手肘固定在身體兩側或前方","伸直手臂","控制彎回"],
["用肩膀出力"]],
["barbell_curl","槓鈴彎舉","Barbell Curl","二頭","","槓鈴",["握距與肩同寬站直","手肘固定彎舉到頂端","慢慢放下"],
["手肘往前抬","身體擺盪"]],
["db_curl","啞鈴彎舉","Dumbbell Curl","二頭","","啞鈴",["雙手拿啞鈴、掌心朝前","彎舉到頂端","慢慢放下"],
["手肘往前移"]],
["hammer_curl","錘式彎舉","Hammer Curl","二頭","肱肌・肱橈肌","啞鈴",["掌心相對握啞鈴，核心收緊","手肘貼近身側，掌心保持相對，彎舉到頂端","控制放下"],
["掌心往上翻","手肘往外打開","後仰甩動借力"]],
["concentration_curl","集中彎舉","Concentration Curl","二頭","短頭","啞鈴",["坐姿，手肘抵在大腿內側","彎舉到頂端停一下","慢慢放下"],
["用肩膀抬"]],
["ez_skull_crusher","仰臥三頭伸展","Skull Crusher","三頭","","槓鈴",["平躺，槓在額頭上方","只彎手肘把槓放到額頭後方","伸直手臂"],
["手肘外開"]],
["close_grip_bench","窄握臥推","Close-Grip Bench Press","三頭","胸","槓鈴",["握距與肩同寬","手肘貼近身體下放","推起到伸直"],
["握太窄造成手腕痛"]],
["db_overhead_ext","啞鈴過頭三頭伸展","Dumbbell Overhead Extension","三頭","長頭","啞鈴",["雙手捧一顆啞鈴舉過頭","彎手肘把啞鈴放到頭後","伸直回頂端"],
["腰部拱起"]],
["db_kickback","啞鈴三頭後踢","Dumbbell Kickback","三頭","","啞鈴",["上身前傾、上臂貼身體","往後伸直手臂","控制彎回"],
["上臂下垂"]],
["diamond_push_up","鑽石伏地挺身","Diamond Push-Up","三頭","胸","自體重",["雙手拇指食指圍成菱形","身體一直線下降","推回起點"],
["手肘外開"]],
["bench_dip","板凳撐體","Bench Dip","三頭","","自體重",["雙手撐在椅子邊緣","彎手肘下降","推回到伸直"],
["下降太深傷肩"]],
["bayesian_curl","背後繩索彎舉","Bayesian Cable Curl","二頭","長頭","繩索",["背對低位滑輪，單手握把手往前站一步，手臂留在身體後面","上臂不動，掌心朝上彎舉到頂端","慢慢放到手臂伸直，感覺二頭被拉長"],
["手肘往前移動","身體前彎借力"]],
["rope_hammer_curl","繩索錘式彎舉","Rope Hammer Curl","二頭","肱肌・肱橈肌","繩索",["滑輪在最低、裝上雙頭繩，靠近滑輪站，掌心相對","手肘貼身體不動，彎到雙手接近胸口停一下","慢慢放到手臂伸直"],
["只彎到一半","手肘往前抬"]],
["wrist_curl","腕彎舉","Wrist Curl","二頭","前臂","啞鈴",["前臂放在大腿上，手腕懸空","手腕往上捲","慢慢放下"],
["用手臂抬"]],
["plank","棒式","Plank","核心","腹橫肌","自體重",["手肘撐地在肩膀正下方","身體從頭到腳一直線","維持呼吸（次數欄可填秒數）"],
["屁股過高或下塌"]],
["hanging_leg_raise","懸垂舉腿","Hanging Leg Raise","核心","下腹・髖屈肌","自體重",["吊在單槓上","捲起骨盆把腿抬高","慢慢放下不擺盪"],
["用擺盪甩腿"]],
["cable_crunch","繩索捲腹","Cable Crunch","核心","腹直肌","繩索",["跪在滑輪前，繩子在頭兩側","捲腹把手肘帶向膝蓋","慢慢回到起點"],
["用髖部往下坐"]],
["ab_wheel","健腹輪","Ab Wheel Rollout","核心","腹直肌","自體重",["跪姿握健腹輪","往前推出，保持腹部收緊","用腹部拉回"],
["腰部塌陷"]],
["crunch","捲腹","Crunch","核心","腹直肌","自體重",["仰躺屈膝","肩胛離地捲起","慢慢放下"],
["用手拉脖子"]],
["machine_crunch","腹部訓練機","Abdominal Crunch Machine","核心","腹直肌","機械",["調整座椅坐穩，雙腳勾在滾筒後方，雙手握住頭兩側的握把","吐氣，用腹部把胸口往骨盆捲，同時膝蓋微微抬起","底部夾緊腹部停一下，慢慢回到坐直"],
["用手臂硬拉握把","只彎髖部，背部沒有捲起來","回程太快，讓重量片撞擊"]],
["side_plank","側棒式","Side Plank","核心","腹斜肌","自體重",["側躺、手肘撐地","髖部抬起成一直線","維持（次數欄可填秒數）"],
["髖部下垂"]],
["russian_twist","俄羅斯轉體","Russian Twist","核心","腹斜肌","啞鈴",["坐姿上身後傾，雙手拿啞鈴","左右轉動上身","保持背部挺直"],
["只動手不轉身體"]],
["dead_bug","死蟲式","Dead Bug","核心","腹橫肌","自體重",["仰躺，手腳舉起","對側手腳慢慢伸直","下背貼地換邊"],
["下背離地"]],
["leg_raise","仰臥抬腿","Lying Leg Raise","核心","下腹","自體重",["仰躺、雙手放身體兩側","雙腿伸直抬起","慢慢放下不碰地"],
["下背拱起"]],
["pallof_press","繩索抗旋轉推","Pallof Press","核心","腹斜肌","繩索",["側對滑輪，握把在胸前","往前推直並抵抗旋轉","收回胸前"],
["身體被拉著轉"]],
["mountain_climber","登山者","Mountain Climber","核心","全身","自體重",["伏地挺身起始姿勢","左右腳交替往胸口提膝","保持臀部穩定"],
["屁股翹高"]],
["bicycle_crunch","交替捲腹","Bicycle Crunch","核心","腹斜肌","自體重",["仰躺、雙手輕扶頭側","手肘與對側膝蓋靠近","左右交替"],
["速度太快沒有控制"]]];

// 內建課表：一週 2–6 練。以 Karxus 的一週 4 練為基底，依「每個部位一週練兩次」排。
// 由 plan/programs.md 的規格產生，iOS 版在 ExerciseCatalog.swift 的 BuiltInPrograms。
export const BUILTIN_PROGRAMS = {
 "2": {
  "name": "一週 2 練",
  "subtitle": "全身 A、B 輪替，每個部位一週練兩次",
  "days": [
   {
    "name": "全身 A",
    "parts": "全身",
    "items": [
     {
      "key": "bench",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "lat_pulldown",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "hack_squat",
      "sets": 3,
      "min": 6,
      "max": 10,
      "rest": 150
     },
     {
      "key": "rdl",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "shoulder_press",
      "sets": 2,
      "min": 8,
      "max": 10,
      "rest": 90
     },
     {
      "key": "lateral_raise",
      "sets": 3,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "incline_db_curl",
      "sets": 2,
      "min": 10,
      "max": 12,
      "rest": 60
     },
     {
      "key": "triceps_pushdown",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "全身 B",
    "parts": "全身",
    "items": [
     {
      "key": "incline_db_press",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "chest_supported_row",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "leg_press",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 120
     },
     {
      "key": "seated_leg_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 90
     },
     {
      "key": "lateral_raise",
      "sets": 3,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "standing_calf_raise",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "cable_curl",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "overhead_triceps_ext",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "hanging_leg_raise",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   }
  ]
 },
 "3": {
  "name": "一週 3 練",
  "subtitle": "上半身、下半身＋腹、全身輪替，每個部位一週練兩次",
  "days": [
   {
    "name": "上半身 Upper",
    "parts": "胸・背・肩・手臂",
    "items": [
     {
      "key": "incline_chest_press",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "pull_up",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "cable_row",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "lateral_raise",
      "sets": 4,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "cable_fly",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "cable_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "overhead_triceps_ext",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "rear_delt_cable_fly",
      "sets": 2,
      "min": 15,
      "max": 20,
      "rest": 60
     }
    ]
   },
   {
    "name": "下半身＋腹 Lower + Abs",
    "parts": "股四頭・腿後側・臀・小腿・腹",
    "items": [
     {
      "key": "hack_squat",
      "sets": 3,
      "min": 6,
      "max": 10,
      "rest": 150
     },
     {
      "key": "rdl",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "leg_press",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 120
     },
     {
      "key": "seated_leg_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 90
     },
     {
      "key": "leg_extension",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "standing_calf_raise",
      "sets": 4,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "hanging_leg_raise",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "全身 Full Body",
    "parts": "全身",
    "items": [
     {
      "key": "bench",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "chest_supported_row",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "back_squat",
      "sets": 3,
      "min": 6,
      "max": 10,
      "rest": 150
     },
     {
      "key": "hip_thrust",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 90
     },
     {
      "key": "lateral_raise",
      "sets": 3,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "incline_db_curl",
      "sets": 2,
      "min": 10,
      "max": 12,
      "rest": 60
     },
     {
      "key": "triceps_pushdown",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "cable_crunch",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   }
  ]
 },
 "4": {
  "name": "一週 4 練",
  "subtitle": "推、拉、腿、上半身輪替，練完自動換下一天",
  "days": [
   {
    "name": "推日 Push",
    "parts": "胸・肩・三頭",
    "items": [
     {
      "key": "bench",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "incline_db_press",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "shoulder_press",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 90
     },
     {
      "key": "lateral_raise",
      "sets": 4,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "cable_fly",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "triceps_pushdown",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "overhead_triceps_ext",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "拉日 Pull",
    "parts": "背・二頭・腹",
    "items": [
     {
      "key": "lat_pulldown",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "chest_supported_row",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "single_arm_pulldown",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "seated_cable_row",
      "sets": 2,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "reverse_pec_deck",
      "sets": 3,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "incline_db_curl",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 60
     },
     {
      "key": "preacher_curl",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "hanging_leg_raise",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "腿日 Legs",
    "parts": "股四頭・腿後側・臀・小腿",
    "items": [
     {
      "key": "hack_squat",
      "sets": 3,
      "min": 6,
      "max": 10,
      "rest": 150
     },
     {
      "key": "rdl",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "leg_press",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 120
     },
     {
      "key": "seated_leg_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 90
     },
     {
      "key": "hip_thrust",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 90
     },
     {
      "key": "leg_extension",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "standing_calf_raise",
      "sets": 4,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "上半身 Upper",
    "parts": "胸・背・肩・手臂",
    "items": [
     {
      "key": "incline_chest_press",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "pull_up",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "cable_row",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "lateral_raise",
      "sets": 4,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "cable_fly",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "cable_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "overhead_triceps_ext",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "rear_delt_cable_fly",
      "sets": 2,
      "min": 15,
      "max": 20,
      "rest": 60
     }
    ]
   }
  ]
 },
 "5": {
  "name": "一週 5 練",
  "subtitle": "推、拉、腿、上半身、腿＋腹輪替，建議練完腿日休一天",
  "days": [
   {
    "name": "推日 Push",
    "parts": "胸・肩・三頭",
    "items": [
     {
      "key": "bench",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "incline_db_press",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "shoulder_press",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 90
     },
     {
      "key": "lateral_raise",
      "sets": 4,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "cable_fly",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "triceps_pushdown",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "overhead_triceps_ext",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "拉日 Pull",
    "parts": "背・二頭・腹",
    "items": [
     {
      "key": "lat_pulldown",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "chest_supported_row",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "single_arm_pulldown",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "seated_cable_row",
      "sets": 2,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "reverse_pec_deck",
      "sets": 3,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "incline_db_curl",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 60
     },
     {
      "key": "preacher_curl",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "hanging_leg_raise",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "腿日 Legs",
    "parts": "股四頭・腿後側・臀・小腿",
    "items": [
     {
      "key": "hack_squat",
      "sets": 3,
      "min": 6,
      "max": 10,
      "rest": 150
     },
     {
      "key": "rdl",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "leg_press",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 120
     },
     {
      "key": "seated_leg_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 90
     },
     {
      "key": "hip_thrust",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 90
     },
     {
      "key": "leg_extension",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "standing_calf_raise",
      "sets": 4,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "上半身 Upper",
    "parts": "胸・背・肩・手臂",
    "items": [
     {
      "key": "incline_chest_press",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "pull_up",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "cable_row",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "lateral_raise",
      "sets": 4,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "cable_fly",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "cable_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "overhead_triceps_ext",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "rear_delt_cable_fly",
      "sets": 2,
      "min": 15,
      "max": 20,
      "rest": 60
     }
    ]
   },
   {
    "name": "腿＋腹 Legs + Abs",
    "parts": "股四頭・腿後側・小腿・腹",
    "items": [
     {
      "key": "back_squat",
      "sets": 3,
      "min": 6,
      "max": 10,
      "rest": 150
     },
     {
      "key": "bulgarian_split_squat",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 90
     },
     {
      "key": "lying_leg_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 90
     },
     {
      "key": "leg_extension",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "seated_calf_raise",
      "sets": 3,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "cable_crunch",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   }
  ]
 },
 "6": {
  "name": "一週 6 練",
  "subtitle": "推、拉、腿各練兩次，每個部位一週練兩次",
  "days": [
   {
    "name": "推日 Push",
    "parts": "胸・肩・三頭",
    "items": [
     {
      "key": "bench",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "incline_db_press",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "shoulder_press",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 90
     },
     {
      "key": "lateral_raise",
      "sets": 4,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "cable_fly",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "triceps_pushdown",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "overhead_triceps_ext",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "拉日 Pull",
    "parts": "背・二頭・腹",
    "items": [
     {
      "key": "lat_pulldown",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "chest_supported_row",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "single_arm_pulldown",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "seated_cable_row",
      "sets": 2,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "reverse_pec_deck",
      "sets": 3,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "incline_db_curl",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 60
     },
     {
      "key": "preacher_curl",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "hanging_leg_raise",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "腿日 Legs",
    "parts": "股四頭・腿後側・臀・小腿",
    "items": [
     {
      "key": "hack_squat",
      "sets": 3,
      "min": 6,
      "max": 10,
      "rest": 150
     },
     {
      "key": "rdl",
      "sets": 3,
      "min": 8,
      "max": 10,
      "rest": 120
     },
     {
      "key": "leg_press",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 120
     },
     {
      "key": "seated_leg_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 90
     },
     {
      "key": "hip_thrust",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 90
     },
     {
      "key": "leg_extension",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "standing_calf_raise",
      "sets": 4,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "推日 B Push",
    "parts": "胸・肩・三頭",
    "items": [
     {
      "key": "incline_chest_press",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "db_shoulder_press",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 90
     },
     {
      "key": "cable_fly",
      "sets": 3,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "lateral_raise",
      "sets": 4,
      "min": 12,
      "max": 20,
      "rest": 60
     },
     {
      "key": "cross_cable_pushdown",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "overhead_triceps_ext",
      "sets": 2,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   },
   {
    "name": "拉日 B Pull",
    "parts": "背・後三角・二頭・腹",
    "items": [
     {
      "key": "pull_up",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 120
     },
     {
      "key": "cable_row",
      "sets": 3,
      "min": 10,
      "max": 12,
      "rest": 90
     },
     {
      "key": "straight_arm_pulldown",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "rear_delt_cable_fly",
      "sets": 3,
      "min": 15,
      "max": 20,
      "rest": 60
     },
     {
      "key": "cable_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     },
     {
      "key": "ab_wheel",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 60
     }
    ]
   },
   {
    "name": "腿＋腹 Legs + Abs",
    "parts": "股四頭・腿後側・小腿・腹",
    "items": [
     {
      "key": "back_squat",
      "sets": 3,
      "min": 6,
      "max": 10,
      "rest": 150
     },
     {
      "key": "bulgarian_split_squat",
      "sets": 3,
      "min": 8,
      "max": 12,
      "rest": 90
     },
     {
      "key": "lying_leg_curl",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 90
     },
     {
      "key": "leg_extension",
      "sets": 2,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "seated_calf_raise",
      "sets": 3,
      "min": 12,
      "max": 15,
      "rest": 60
     },
     {
      "key": "cable_crunch",
      "sets": 3,
      "min": 10,
      "max": 15,
      "rest": 60
     }
    ]
   }
  ]
 }
};

// 不屬於內建課表、只放在菜單庫的單日菜單
export const EXTRA_MENUS = [
  { "name": "肩＋核心 Shoulders + Core", "parts": "肩・腹", "items": [
    { "key": "db_shoulder_press", "sets": 3, "min": 6, "max": 8, "rest": 120 },
    { "key": "cable_lateral_raise", "sets": 3, "min": 12, "max": 15, "rest": 60 },
    { "key": "face_pull", "sets": 3, "min": 12, "max": 20, "rest": 60 },
    { "key": "machine_crunch", "sets": 3, "min": 10, "max": 15, "rest": 60 },
    { "key": "leg_raise", "sets": 3, "min": 10, "max": 15, "rest": 60 },
    { "key": "pallof_press", "sets": 3, "min": 10, "max": 12, "rest": 60 }
  ] }
];
export const PROGRAM_DAYS = [2, 3, 4, 5, 6];
export const BUILTIN_ROUTINE = BUILTIN_PROGRAMS[4];
