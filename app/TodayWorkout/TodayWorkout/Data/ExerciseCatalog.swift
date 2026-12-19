import Foundation

struct CatalogEntry {
    let key: String
    let name: String
    let en: String
    let part: BodyPart
    let secondary: String
    let equipment: Equipment
    let steps: [String]
    let mistakes: [String]

    func make() -> Exercise {
        Exercise(key: key, name: name, englishName: en, part: part, secondary: secondary,
                 equipment: equipment, steps: steps, mistakes: mistakes)
    }
}

private func x(_ key: String, _ name: String, _ en: String, _ part: BodyPart, _ secondary: String,
               _ eq: Equipment, _ steps: [String], _ mistakes: [String]) -> CatalogEntry {
    CatalogEntry(key: key, name: name, en: en, part: part, secondary: secondary, equipment: eq, steps: steps, mistakes: mistakes)
}

/// 內建動作庫（約 100 個）。順序也代表自動安排時的優先順序：複合動作在前。
enum ExerciseCatalog {
    static let all: [CatalogEntry] = chest + back + shoulders + legs + arms + core

    /// 內建動作的中文名，給菜單庫預覽用
    static let names: [String: String] = Dictionary(all.map { ($0.key, $0.name) }, uniquingKeysWith: { a, _ in a })

    static let order: [String: Int] = {
        var d: [String: Int] = [:]
        for (i, e) in all.enumerated() { d[e.key] = i }
        return d
    }()

    // MARK: 胸
    static let chest: [CatalogEntry] = [
        x("bench", "槓鈴臥推", "Bench Press", .chest, "三頭・前三角", .barbell,
          ["躺平後雙腳踩穩，肩胛骨後收下壓", "握距略寬於肩，槓鈴下放到胸口中下緣", "吐氣把槓推回肩膀正上方"],
          ["屁股離開椅面", "手肘過度外開，肩膀前側不舒服"]),
        x("incline_db_press", "上斜啞鈴臥推", "Incline Dumbbell Press", .chest, "上胸・前三角", .dumbbell,
          ["椅背調 30–45 度，啞鈴放在胸口兩側", "肩胛後收，往上推到兩顆啞鈴靠近", "慢慢下放到上胸兩側"],
          ["椅背太高，變成肩推"]),
        x("incline_chest_press", "上斜胸推", "Incline Chest Press", .chest, "上胸・三頭", .machine,
          ["調整座椅讓握把對齊上胸", "背貼椅背、肩胛後收", "推出到手臂接近伸直再控制回來"],
          ["推到底時聳肩"]),
        x("cable_fly", "繩索夾胸", "Cable Fly", .chest, "前三角", .cable,
          ["滑輪調到肩高，跨步站穩、身體微前傾", "手肘微彎，像抱大樹一樣往前合", "感覺胸肌伸展後慢慢打開"],
          ["手肘彎曲角度一直變，變成推的動作"]),
        x("db_bench", "啞鈴臥推", "Dumbbell Bench Press", .chest, "三頭・前三角", .dumbbell,
          ["平躺，啞鈴在胸口兩側", "推起到手臂伸直、啞鈴靠近", "下放到感覺胸部伸展"],
          ["下放太快、反彈推起"]),
        x("incline_bench", "上斜槓鈴臥推", "Incline Bench Press", .chest, "上胸・前三角", .barbell,
          ["椅背 30 度，肩胛後收", "槓鈴下放到鎖骨下方", "垂直往上推"],
          ["腰部過度拱起"]),
        x("decline_bench", "下斜臥推", "Decline Bench Press", .chest, "下胸・三頭", .barbell,
          ["雙腳勾好固定", "槓鈴下放到下胸", "推回起始位置"],
          ["沒固定好腳就開始"]),
        x("chest_press", "坐姿胸推", "Machine Chest Press", .chest, "三頭", .machine,
          ["握把對齊胸口中段", "背貼椅背往前推", "控制速度回到胸前"],
          ["座椅太低，推的位置變成肩膀"]),
        x("pec_deck", "蝴蝶機夾胸", "Pec Deck", .chest, "", .machine,
          ["手臂放在擋板或握把上，手肘微彎", "往中間合起並停一下", "慢慢打開到胸部伸展"],
          ["打開太多，肩膀前側拉傷"]),
        x("db_fly", "啞鈴飛鳥", "Dumbbell Fly", .chest, "", .dumbbell,
          ["平躺，啞鈴在胸口上方，手肘微彎", "以弧線往兩側打開", "用胸肌把啞鈴合回來"],
          ["重量太重，手肘越彎越多"]),
        x("low_cable_fly", "低位繩索夾胸", "Low-to-High Cable Fly", .chest, "上胸", .cable,
          ["滑輪調到最低，握把在身體兩側", "由下往上斜向合到臉前", "控制回到起點"],
          ["用聳肩代替胸部發力"]),
        x("push_up", "伏地挺身", "Push-Up", .chest, "三頭・核心", .bodyweight,
          ["雙手略寬於肩，身體一直線", "胸口下降接近地面", "推回起點"],
          ["腰往下塌", "只做半程"]),
        x("incline_push_up", "上斜伏地挺身", "Incline Push-Up", .chest, "三頭", .bodyweight,
          ["雙手撐在椅子或檯面上", "身體保持一直線下降", "推回起點"],
          ["屁股翹高"]),
        x("dips", "雙槓撐體", "Dips", .chest, "三頭・前三角", .bodyweight,
          ["撐在雙槓上，身體微前傾", "下降到上臂與地面平行", "推回到手臂伸直"],
          ["下降太深，肩膀不適"]),
        x("db_pullover", "啞鈴仰臥拉舉", "Dumbbell Pullover", .chest, "背闊肌", .dumbbell,
          ["上背橫躺在椅上，雙手捧一顆啞鈴", "手肘微彎往頭後方下放", "拉回到胸口上方"],
          ["腰部拱起代償"]),
        x("smith_bench", "史密斯臥推", "Smith Machine Bench Press", .chest, "三頭", .machine,
          ["槓的位置對準胸口中下緣", "肩胛後收下壓", "推起後控制下放"],
          ["椅子位置放錯，槓落在脖子附近"])
    ]

    // MARK: 背
    static let back: [CatalogEntry] = [
        x("lat_pulldown", "滑輪下拉", "Lat Pulldown", .back, "二頭", .cable,
          ["握距略寬於肩，大腿固定", "胸口挺起，把槓拉到鎖骨", "控制回到手臂伸直"],
          ["身體後仰太多", "用手臂硬拉"]),
        x("chest_supported_row", "胸靠式划船", "Chest-Supported Row", .back, "中背・後三角", .machine,
          ["胸口貼緊靠墊", "手肘往後拉、肩胛夾緊", "慢慢伸直手臂"],
          ["胸口離開靠墊借力"]),
        x("single_arm_pulldown", "單手繩索下拉", "Single-Arm Cable Pulldown", .back, "背闊肌", .cable,
          ["單手握把，身體略側向滑輪", "手肘往腰側拉", "感覺背闊肌伸展再回去"],
          ["身體旋轉代償"]),
        x("seated_cable_row", "坐姿繩索划船", "Seated Cable Row", .back, "中背・二頭", .cable,
          ["坐穩、膝蓋微彎，背部挺直", "把握把拉到肚臍", "肩胛先放鬆再伸直手臂"],
          ["身體前後大幅擺動"]),
        x("cable_row", "繩索划船", "Cable Row", .back, "中背・二頭", .cable,
          ["面對滑輪站穩或坐穩", "手肘貼近身體往後拉", "控制回到起點"],
          ["聳肩拉"]),
        x("pull_up", "引體向上 / 輔助引體", "Pull-Ups / Assisted Pull-Ups", .back, "二頭", .bodyweight,
          ["正手握槓，略寬於肩", "胸口往槓靠近，拉到下巴過槓", "慢慢下降到手臂伸直"],
          ["用擺盪借力", "只做半程"]),
        x("barbell_row", "槓鈴划船", "Barbell Row", .back, "中背・後三角", .barbell,
          ["髖關節前傾約 45 度，背部打直", "把槓拉到下腹", "控制下放"],
          ["圓背", "身體越站越直"]),
        x("db_row", "單臂啞鈴划船", "One-Arm Dumbbell Row", .back, "背闊肌", .dumbbell,
          ["一手一膝撐在椅上", "啞鈴往髖部方向拉", "放下時讓背部伸展"],
          ["身體轉開借力"]),
        x("deadlift", "硬舉", "Deadlift", .back, "臀・腿後側", .barbell,
          ["槓在腳掌中間，握槓後背打直", "腳推地把槓沿著腿拉起", "站直後以髖關節後推放下"],
          ["圓背拉起", "槓離身體太遠"]),
        x("t_bar_row", "T 槓划船", "T-Bar Row", .back, "中背", .barbell,
          ["跨站在槓兩側，上身前傾", "把握把拉向胸口下緣", "控制下放"],
          ["膝蓋與上身一起起伏"]),
        x("straight_arm_pulldown", "直臂下拉", "Straight-Arm Pulldown", .back, "背闊肌", .cable,
          ["面向高位滑輪，手臂微彎", "以肩膀為軸把槓壓到大腿", "慢慢回到頭前方"],
          ["手肘彎曲變成三頭下壓"]),
        x("machine_row", "坐姿划船機", "Machine Row", .back, "中背", .machine,
          ["胸口貼靠墊，握把與胸同高", "往後拉並夾緊肩胛", "回到伸直"],
          ["聳肩"]),
        x("inverted_row", "反向划船", "Inverted Row", .back, "二頭・後三角", .bodyweight,
          ["在低槓或桌下仰躺握住", "身體一直線把胸口拉向槓", "慢慢放下"],
          ["屁股下垂"]),
        x("chin_up", "反手引體向上", "Chin-Up", .back, "二頭", .bodyweight,
          ["反手握槓，與肩同寬", "拉到下巴過槓", "控制下降"],
          ["用腿擺盪"]),
        x("back_extension", "背伸展", "Back Extension", .back, "下背・臀", .bodyweight,
          ["髖部靠在墊子邊緣", "上身下彎後抬起成一直線", "頂端不要過度後仰"],
          ["抬太高，下背過度伸展"]),
        x("db_shrug", "啞鈴聳肩", "Dumbbell Shrug", .back, "斜方肌", .dumbbell,
          ["雙手拿啞鈴站直", "肩膀垂直往耳朵方向聳起", "停一下再放下"],
          ["肩膀繞圈轉動"])
    ]

    // MARK: 肩
    static let shoulders: [CatalogEntry] = [
        x("shoulder_press", "肩推", "Shoulder Press", .shoulders, "前三角・三頭", .machine,
          ["座椅調到握把與肩同高", "背貼椅背往上推", "控制回到耳朵高度"],
          ["腰部拱起"]),
        x("lateral_raise", "側平舉", "Lateral Raises", .shoulders, "中三角", .dumbbell,
          ["站直，啞鈴在身體兩側", "手肘微彎往兩側抬到肩高", "慢慢放下"],
          ["聳肩", "身體擺盪甩上去"]),
        x("reverse_pec_deck", "反向飛鳥機", "Reverse Pec Deck", .shoulders, "後三角・上背", .machine,
          ["面向機器坐，握把與肩同高", "手臂往後打開", "控制回到前方"],
          ["用上背夾肩胛代替後三角"]),
        x("rear_delt_cable_fly", "後三角繩索飛鳥", "Rear Delt Cable Fly", .shoulders, "後三角", .cable,
          ["兩條繩索交叉握住，滑輪在肩高", "手臂往兩側後方拉開", "慢慢回到交叉"],
          ["重量太重，身體後仰"]),
        x("ohp", "槓鈴肩推", "Overhead Press", .shoulders, "三頭・上胸", .barbell,
          ["站姿握槓於鎖骨前", "臀腹收緊把槓推過頭", "頭往前穿過，槓在頭頂正上方"],
          ["腰過度後仰"]),
        x("db_shoulder_press", "啞鈴肩推", "Dumbbell Shoulder Press", .shoulders, "三頭", .dumbbell,
          ["坐姿，啞鈴在耳朵兩側", "往上推到手臂接近伸直", "控制下放"],
          ["下放太淺"]),
        x("arnold_press", "阿諾肩推", "Arnold Press", .shoulders, "前三角", .dumbbell,
          ["掌心朝自己、啞鈴在胸前", "邊推邊轉手掌朝前", "反向轉回下放"],
          ["轉動太快失去控制"]),
        x("cable_lateral_raise", "繩索側平舉", "Cable Lateral Raise", .shoulders, "中三角", .cable,
          ["滑輪在最低，用遠側手握把", "往外側抬到肩高", "慢慢放回"],
          ["身體傾斜借力"]),
        x("front_raise", "前平舉", "Front Raise", .shoulders, "前三角", .dumbbell,
          ["啞鈴在大腿前", "手臂微彎往前抬到肩高", "控制放下"],
          ["身體後仰甩上去"]),
        x("face_pull", "臉拉", "Face Pull", .shoulders, "後三角・上背", .cable,
          ["繩索調到臉高", "往臉的方向拉並把手往外分開", "控制回去"],
          ["手肘太低變成划船"]),
        x("db_rear_delt_fly", "俯身啞鈴飛鳥", "Bent-Over Dumbbell Fly", .shoulders, "後三角", .dumbbell,
          ["上身前傾，啞鈴自然下垂", "手臂往兩側打開", "慢慢放下"],
          ["上身越抬越高"]),
        x("upright_row", "直立划船", "Upright Row", .shoulders, "斜方肌", .barbell,
          ["握距與肩同寬", "手肘帶動往上拉到胸口高度", "控制放下"],
          ["拉太高造成肩膀夾擠"]),
        x("pike_push_up", "屈體伏地挺身", "Pike Push-Up", .shoulders, "三頭", .bodyweight,
          ["身體折成倒 V 字", "頭往地面下降", "推回起點"],
          ["變成一般伏地挺身"])
    ]

    // MARK: 腿
    static let legs: [CatalogEntry] = [
        x("hack_squat", "哈克深蹲", "Hack Squat", .legs, "股四頭・臀", .machine,
          ["背貼靠墊，雙腳與肩同寬", "膝蓋往腳尖方向蹲下", "腳掌推起回到站姿"],
          ["膝蓋內夾", "蹲太淺"]),
        x("rdl", "羅馬尼亞硬舉", "Romanian Deadlift", .legs, "腿後側・臀", .barbell,
          ["握槓站直，膝蓋微彎", "髖往後推、槓沿著大腿下滑", "感覺腿後側伸展後站起"],
          ["圓背", "蹲下去變成深蹲"]),
        x("leg_press", "腿推", "Leg Press", .legs, "股四頭・臀", .machine,
          ["背與臀貼緊椅背", "放下到膝蓋約 90 度", "推起但不要鎖死膝蓋"],
          ["屁股離開座椅"]),
        x("seated_leg_curl", "坐姿腿彎舉", "Seated Leg Curl", .legs, "腿後側", .machine,
          ["膝蓋對齊機器轉軸", "把墊子往下勾到底", "慢慢回到伸直"],
          ["回程太快"]),
        x("hip_thrust", "臀推", "Hip Thrust", .legs, "臀", .barbell,
          ["上背靠椅子，槓鈴放在髖部", "腳推地把髖部頂高到一直線", "頂端夾緊臀部再放下"],
          ["用下背拱起代替臀部"]),
        x("leg_extension", "腿伸展", "Leg Extension", .legs, "股四頭", .machine,
          ["膝蓋對齊轉軸，墊子在腳踝前", "把腿伸直並停一下", "控制放下"],
          ["甩腿借力"]),
        x("standing_calf_raise", "站姿提踵", "Standing Calf Raise", .legs, "小腿", .machine,
          ["前腳掌踩在踏板邊緣", "踮到最高停一下", "腳跟下沉到底"],
          ["幅度太小、彈震"]),
        x("back_squat", "槓鈴深蹲", "Back Squat", .legs, "股四頭・臀", .barbell,
          ["槓放在上背，腳與肩同寬", "吸氣收緊核心蹲下", "蹲到大腿約平行後站起"],
          ["膝蓋內夾", "腳跟離地"]),
        x("front_squat", "前蹲舉", "Front Squat", .legs, "股四頭・核心", .barbell,
          ["槓放在肩膀前側，手肘抬高", "上身直立往下蹲", "站起時手肘維持高度"],
          ["手肘掉下來導致槓往前滑"]),
        x("goblet_squat", "高腳杯深蹲", "Goblet Squat", .legs, "股四頭・臀", .dumbbell,
          ["雙手捧啞鈴在胸前", "往下蹲，手肘在膝蓋內側", "站起回到起點"],
          ["上身前傾太多"]),
        x("bulgarian_split_squat", "保加利亞分腿蹲", "Bulgarian Split Squat", .legs, "臀・股四頭", .dumbbell,
          ["後腳放在椅子上", "前腳膝蓋彎曲往下蹲", "前腳推地站起"],
          ["前腳離椅子太近"]),
        x("walking_lunge", "啞鈴弓箭步", "Dumbbell Walking Lunge", .legs, "臀・股四頭", .dumbbell,
          ["雙手拿啞鈴往前跨步", "後膝接近地面", "前腳推起換腳前進"],
          ["步伐太小，膝蓋超前過多"]),
        x("lying_leg_curl", "俯臥腿彎舉", "Lying Leg Curl", .legs, "腿後側", .machine,
          ["趴在機器上，墊子在腳踝後", "把腳往臀部方向勾", "慢慢放回"],
          ["屁股翹起"]),
        x("db_rdl", "啞鈴羅馬尼亞硬舉", "Dumbbell Romanian Deadlift", .legs, "腿後側・臀", .dumbbell,
          ["雙手拿啞鈴站直", "髖往後推、啞鈴沿腿下滑", "腿後側伸展後站起"],
          ["圓背"]),
        x("seated_calf_raise", "坐姿提踵", "Seated Calf Raise", .legs, "小腿", .machine,
          ["坐下、墊子壓在膝蓋上", "前腳掌推起到最高", "慢慢下沉"],
          ["彈震借力"]),
        x("hip_abduction", "髖外展機", "Hip Abduction", .legs, "臀中肌", .machine,
          ["坐好、墊子在膝蓋外側", "雙腿往外推開", "控制合回"],
          ["回程太快"]),
        x("glute_bridge", "臀橋", "Glute Bridge", .legs, "臀", .bodyweight,
          ["仰躺屈膝，腳踩地", "臀部往上頂到身體一直線", "夾緊後放下"],
          ["用腰抬起"]),
        x("bw_squat", "徒手深蹲", "Bodyweight Squat", .legs, "股四頭・臀", .bodyweight,
          ["雙腳與肩同寬", "往後坐下蹲", "站起回到起點"],
          ["膝蓋內夾"]),
        x("step_up", "登階", "Dumbbell Step-Up", .legs, "臀・股四頭", .dumbbell,
          ["一腳踩上箱子或椅子", "前腳推起站上去", "控制下來換腳"],
          ["用後腳蹬地借力"]),
        x("smith_squat", "史密斯深蹲", "Smith Machine Squat", .legs, "股四頭・臀", .machine,
          ["槓在上背，腳略往前站", "往下蹲到大腿平行", "推起站直"],
          ["腳站太後面，膝蓋壓力大"]),
        x("single_leg_calf_raise", "單腳提踵", "Single-Leg Calf Raise", .legs, "小腿", .bodyweight,
          ["單腳站在台階邊緣", "踮到最高", "腳跟下沉到底"],
          ["身體晃動"]),
        x("cable_kickback", "繩索後踢腿", "Cable Glute Kickback", .legs, "臀", .cable,
          ["腳踝綁帶扣在低位滑輪", "腿往後上方踢", "控制回來"],
          ["腰部過度後拱"])
    ]

    // MARK: 手臂
    static let arms: [CatalogEntry] = [
        x("triceps_pushdown", "繩索三頭下壓", "Triceps Rope Push-Down", .arms, "三頭", .cable,
          ["手肘貼緊身體兩側", "往下壓到手臂伸直並把繩子分開", "控制回到 90 度"],
          ["手肘往前後移動"]),
        x("overhead_triceps_ext", "過頭三頭伸展", "Overhead Triceps Extension", .arms, "三頭長頭", .cable,
          ["背對滑輪，繩索在頭後", "手肘朝前固定，往前上方伸直", "慢慢彎回頭後"],
          ["手肘外開"]),
        x("incline_db_curl", "上斜啞鈴彎舉", "Incline Dumbbell Curl", .arms, "二頭", .dumbbell,
          ["椅背調 45–60 度，手臂自然垂下", "彎舉到頂端", "完全放下到伸展"],
          ["肩膀往前帶"]),
        x("preacher_curl", "牧師椅彎舉", "Preacher Curl", .arms, "二頭", .machine,
          ["上臂貼緊斜墊", "彎舉到頂端", "慢慢放到接近伸直"],
          ["底部完全放鬆彈起"]),
        x("cable_curl", "繩索二頭彎舉", "Cable Biceps Curl", .arms, "二頭", .cable,
          ["滑輪在最低，手肘貼身體", "彎舉到頂端", "控制放下"],
          ["身體後仰"]),
        x("cable_triceps_ext", "繩索三頭伸展", "Cable Triceps Extension", .arms, "三頭", .cable,
          ["手肘固定在身體兩側或前方", "伸直手臂", "控制彎回"],
          ["用肩膀出力"]),
        x("barbell_curl", "槓鈴彎舉", "Barbell Curl", .arms, "二頭", .barbell,
          ["握距與肩同寬站直", "手肘固定彎舉到頂端", "慢慢放下"],
          ["身體擺盪"]),
        x("db_curl", "啞鈴彎舉", "Dumbbell Curl", .arms, "二頭", .dumbbell,
          ["雙手拿啞鈴、掌心朝前", "彎舉到頂端", "慢慢放下"],
          ["手肘往前移"]),
        x("hammer_curl", "錘式彎舉", "Hammer Curl", .arms, "肱橈肌・二頭", .dumbbell,
          ["掌心相對握啞鈴", "彎舉到頂端", "控制放下"],
          ["甩動借力"]),
        x("concentration_curl", "集中彎舉", "Concentration Curl", .arms, "二頭", .dumbbell,
          ["坐姿，手肘抵在大腿內側", "彎舉到頂端停一下", "慢慢放下"],
          ["用肩膀抬"]),
        x("ez_skull_crusher", "仰臥三頭伸展", "Skull Crusher", .arms, "三頭", .barbell,
          ["平躺，槓在額頭上方", "只彎手肘把槓放到額頭後方", "伸直手臂"],
          ["手肘外開"]),
        x("close_grip_bench", "窄握臥推", "Close-Grip Bench Press", .arms, "三頭・胸", .barbell,
          ["握距與肩同寬", "手肘貼近身體下放", "推起到伸直"],
          ["握太窄造成手腕痛"]),
        x("db_overhead_ext", "啞鈴過頭三頭伸展", "Dumbbell Overhead Extension", .arms, "三頭長頭", .dumbbell,
          ["雙手捧一顆啞鈴舉過頭", "彎手肘把啞鈴放到頭後", "伸直回頂端"],
          ["腰部拱起"]),
        x("db_kickback", "啞鈴三頭後踢", "Dumbbell Kickback", .arms, "三頭", .dumbbell,
          ["上身前傾、上臂貼身體", "往後伸直手臂", "控制彎回"],
          ["上臂下垂"]),
        x("diamond_push_up", "鑽石伏地挺身", "Diamond Push-Up", .arms, "三頭・胸", .bodyweight,
          ["雙手拇指食指圍成菱形", "身體一直線下降", "推回起點"],
          ["手肘外開"]),
        x("bench_dip", "板凳撐體", "Bench Dip", .arms, "三頭", .bodyweight,
          ["雙手撐在椅子邊緣", "彎手肘下降", "推回到伸直"],
          ["下降太深傷肩"]),
        x("bayesian_curl", "背後繩索彎舉", "Bayesian Cable Curl", .arms, "二頭長頭", .cable,
          ["背對低位滑輪，手臂在身後", "彎舉到身體前側", "慢慢放回"],
          ["手肘往前移動"]),
        x("wrist_curl", "腕彎舉", "Wrist Curl", .arms, "前臂", .dumbbell,
          ["前臂放在大腿上，手腕懸空", "手腕往上捲", "慢慢放下"],
          ["用手臂抬"])
    ]

    // MARK: 核心
    static let core: [CatalogEntry] = [
        x("plank", "棒式", "Plank", .core, "腹橫肌", .bodyweight,
          ["手肘撐地在肩膀正下方", "身體從頭到腳一直線", "維持呼吸（次數欄可填秒數）"],
          ["屁股過高或下塌"]),
        x("hanging_leg_raise", "懸垂舉腿", "Hanging Leg Raise", .core, "下腹・髖屈肌", .bodyweight,
          ["吊在單槓上", "捲起骨盆把腿抬高", "慢慢放下不擺盪"],
          ["用擺盪甩腿"]),
        x("cable_crunch", "繩索捲腹", "Cable Crunch", .core, "腹直肌", .cable,
          ["跪在滑輪前，繩子在頭兩側", "捲腹把手肘帶向膝蓋", "慢慢回到起點"],
          ["用髖部往下坐"]),
        x("ab_wheel", "健腹輪", "Ab Wheel Rollout", .core, "腹直肌", .bodyweight,
          ["跪姿握健腹輪", "往前推出，保持腹部收緊", "用腹部拉回"],
          ["腰部塌陷"]),
        x("crunch", "捲腹", "Crunch", .core, "腹直肌", .bodyweight,
          ["仰躺屈膝", "肩胛離地捲起", "慢慢放下"],
          ["用手拉脖子"]),
        x("side_plank", "側棒式", "Side Plank", .core, "腹斜肌", .bodyweight,
          ["側躺、手肘撐地", "髖部抬起成一直線", "維持（次數欄可填秒數）"],
          ["髖部下垂"]),
        x("russian_twist", "俄羅斯轉體", "Russian Twist", .core, "腹斜肌", .dumbbell,
          ["坐姿上身後傾，雙手拿啞鈴", "左右轉動上身", "保持背部挺直"],
          ["只動手不轉身體"]),
        x("dead_bug", "死蟲式", "Dead Bug", .core, "腹橫肌", .bodyweight,
          ["仰躺，手腳舉起", "對側手腳慢慢伸直", "下背貼地換邊"],
          ["下背離地"]),
        x("leg_raise", "仰臥抬腿", "Lying Leg Raise", .core, "下腹", .bodyweight,
          ["仰躺、雙手放身體兩側", "雙腿伸直抬起", "慢慢放下不碰地"],
          ["下背拱起"]),
        x("pallof_press", "繩索抗旋轉推", "Pallof Press", .core, "腹斜肌", .cable,
          ["側對滑輪，握把在胸前", "往前推直並抵抗旋轉", "收回胸前"],
          ["身體被拉著轉"]),
        x("mountain_climber", "登山者", "Mountain Climber", .core, "全身", .bodyweight,
          ["伏地挺身起始姿勢", "左右腳交替往胸口提膝", "保持臀部穩定"],
          ["屁股翹高"]),
        x("bicycle_crunch", "交替捲腹", "Bicycle Crunch", .core, "腹斜肌", .bodyweight,
          ["仰躺、雙手輕扶頭側", "手肘與對側膝蓋靠近", "左右交替"],
          ["速度太快沒有控制"])
    ]
}

/// 內建課表：一週 2–6 練。以 Karxus 的一週 4 練為基底，依「每個部位一週練兩次」排（規格見 plan/programs.md）。
enum BuiltInPrograms {
    struct Item { let key: String; let sets: Int; let min: Int; let max: Int; let rest: Int }
    struct Day { let name: String; let parts: String; let items: [Item] }
    struct Program { let daysPerWeek: Int; let subtitle: String; let days: [Day]
        var name: String { "一週 \(daysPerWeek) 練" }
    }

    static let range = 2...6

    /// 菜單庫的預設單日菜單：取自各天數的內建課表（以一週 4 練為基底排前面），同名只留一份，再依類型排序
    static let presets: [Day] = {
        var seen = Set<String>()
        var out: [Day] = []
        for n in [4, 5, 6, 3, 2] {
            for d in program(n).days where !seen.contains(d.name) {
                seen.insert(d.name)
                out.append(d)
            }
        }
        return out.enumerated()
            .sorted { (MenuType.of($0.element.name).rank, $0.offset) < (MenuType.of($1.element.name).rank, $1.offset) }
            .map(\.element)
    }()

    /// 菜單名稱去掉英文，例如「推日 B Push」→「推日 B」
    static func shortName(_ name: String) -> String {
        name.replacingOccurrences(of: "\\s+[A-Za-z]{2,}[A-Za-z +]*$", with: "", options: .regularExpression)
    }

    /// 例如「推日、拉日、腿日、上半身」
    static func summary(_ n: Int) -> String {
        program(n).days.map { shortName($0.name) }.joined(separator: "、")
    }

    /// 一週 n 練的內建課表；超出 2–6 時取最接近的天數
    static func program(_ n: Int) -> Program {
        let d = min(max(n, range.lowerBound), range.upperBound)
        return all.first { $0.daysPerWeek == d } ?? all[2]
    }

    private static let day0 = Day(name: "全身 A", parts: "全身", items: [
        Item(key: "bench", sets: 3, min: 8, max: 10, rest: 120),
        Item(key: "lat_pulldown", sets: 3, min: 8, max: 12, rest: 120),
        Item(key: "hack_squat", sets: 3, min: 6, max: 10, rest: 150),
        Item(key: "rdl", sets: 3, min: 8, max: 10, rest: 120),
        Item(key: "shoulder_press", sets: 2, min: 8, max: 10, rest: 90),
        Item(key: "lateral_raise", sets: 3, min: 12, max: 20, rest: 60),
        Item(key: "incline_db_curl", sets: 2, min: 10, max: 12, rest: 60),
        Item(key: "triceps_pushdown", sets: 2, min: 10, max: 15, rest: 60)
    ])
    private static let day1 = Day(name: "全身 B", parts: "全身", items: [
        Item(key: "incline_db_press", sets: 3, min: 8, max: 10, rest: 120),
        Item(key: "chest_supported_row", sets: 3, min: 8, max: 12, rest: 120),
        Item(key: "leg_press", sets: 3, min: 10, max: 15, rest: 120),
        Item(key: "seated_leg_curl", sets: 3, min: 10, max: 15, rest: 90),
        Item(key: "lateral_raise", sets: 3, min: 12, max: 20, rest: 60),
        Item(key: "standing_calf_raise", sets: 3, min: 10, max: 15, rest: 60),
        Item(key: "cable_curl", sets: 2, min: 10, max: 15, rest: 60),
        Item(key: "overhead_triceps_ext", sets: 2, min: 10, max: 15, rest: 60),
        Item(key: "hanging_leg_raise", sets: 2, min: 10, max: 15, rest: 60)
    ])
    private static let day2 = Day(name: "上半身 Upper", parts: "胸・背・肩・手臂", items: [
        Item(key: "incline_chest_press", sets: 3, min: 8, max: 12, rest: 120),
        Item(key: "pull_up", sets: 3, min: 8, max: 12, rest: 120),
        Item(key: "cable_row", sets: 3, min: 10, max: 12, rest: 90),
        Item(key: "lateral_raise", sets: 4, min: 12, max: 20, rest: 60),
        Item(key: "cable_fly", sets: 2, min: 12, max: 15, rest: 60),
        Item(key: "cable_curl", sets: 3, min: 10, max: 15, rest: 60),
        Item(key: "cable_triceps_ext", sets: 3, min: 10, max: 15, rest: 60),
        Item(key: "rear_delt_cable_fly", sets: 2, min: 15, max: 20, rest: 60)
    ])
    private static let day3 = Day(name: "下半身＋腹 Lower + Abs", parts: "股四頭・腿後側・臀・小腿・腹", items: [
        Item(key: "hack_squat", sets: 3, min: 6, max: 10, rest: 150),
        Item(key: "rdl", sets: 3, min: 8, max: 10, rest: 120),
        Item(key: "leg_press", sets: 3, min: 10, max: 15, rest: 120),
        Item(key: "seated_leg_curl", sets: 3, min: 10, max: 15, rest: 90),
        Item(key: "leg_extension", sets: 2, min: 12, max: 15, rest: 60),
        Item(key: "standing_calf_raise", sets: 4, min: 10, max: 15, rest: 60),
        Item(key: "hanging_leg_raise", sets: 3, min: 10, max: 15, rest: 60)
    ])
    private static let day4 = Day(name: "全身 Full Body", parts: "全身", items: [
        Item(key: "bench", sets: 3, min: 8, max: 10, rest: 120),
        Item(key: "chest_supported_row", sets: 3, min: 8, max: 12, rest: 120),
        Item(key: "back_squat", sets: 3, min: 6, max: 10, rest: 150),
        Item(key: "hip_thrust", sets: 3, min: 8, max: 12, rest: 90),
        Item(key: "lateral_raise", sets: 3, min: 12, max: 20, rest: 60),
        Item(key: "incline_db_curl", sets: 2, min: 10, max: 12, rest: 60),
        Item(key: "triceps_pushdown", sets: 2, min: 10, max: 15, rest: 60),
        Item(key: "cable_crunch", sets: 2, min: 10, max: 15, rest: 60)
    ])
    private static let day5 = Day(name: "推日 Push", parts: "胸・肩・三頭", items: [
        Item(key: "bench", sets: 3, min: 8, max: 10, rest: 120),
        Item(key: "incline_db_press", sets: 3, min: 8, max: 10, rest: 120),
        Item(key: "shoulder_press", sets: 3, min: 8, max: 10, rest: 90),
        Item(key: "lateral_raise", sets: 4, min: 12, max: 20, rest: 60),
        Item(key: "cable_fly", sets: 2, min: 12, max: 15, rest: 60),
        Item(key: "triceps_pushdown", sets: 3, min: 10, max: 15, rest: 60),
        Item(key: "overhead_triceps_ext", sets: 2, min: 10, max: 15, rest: 60)
    ])
    private static let day6 = Day(name: "拉日 Pull", parts: "背・二頭・腹", items: [
        Item(key: "lat_pulldown", sets: 3, min: 8, max: 12, rest: 120),
        Item(key: "chest_supported_row", sets: 3, min: 8, max: 12, rest: 120),
        Item(key: "single_arm_pulldown", sets: 3, min: 10, max: 12, rest: 90),
        Item(key: "seated_cable_row", sets: 2, min: 10, max: 12, rest: 90),
        Item(key: "reverse_pec_deck", sets: 3, min: 12, max: 20, rest: 60),
        Item(key: "incline_db_curl", sets: 3, min: 10, max: 12, rest: 60),
        Item(key: "preacher_curl", sets: 2, min: 10, max: 15, rest: 60),
        Item(key: "hanging_leg_raise", sets: 3, min: 10, max: 15, rest: 60)
    ])
    private static let day7 = Day(name: "腿日 Legs", parts: "股四頭・腿後側・臀・小腿", items: [
        Item(key: "hack_squat", sets: 3, min: 6, max: 10, rest: 150),
        Item(key: "rdl", sets: 3, min: 8, max: 10, rest: 120),
        Item(key: "leg_press", sets: 3, min: 10, max: 15, rest: 120),
        Item(key: "seated_leg_curl", sets: 3, min: 10, max: 15, rest: 90),
        Item(key: "hip_thrust", sets: 3, min: 8, max: 12, rest: 90),
        Item(key: "leg_extension", sets: 2, min: 12, max: 15, rest: 60),
        Item(key: "standing_calf_raise", sets: 4, min: 10, max: 15, rest: 60)
    ])
    private static let day8 = Day(name: "腿＋腹 Legs + Abs", parts: "股四頭・腿後側・小腿・腹", items: [
        Item(key: "back_squat", sets: 3, min: 6, max: 10, rest: 150),
        Item(key: "bulgarian_split_squat", sets: 3, min: 8, max: 12, rest: 90),
        Item(key: "lying_leg_curl", sets: 3, min: 10, max: 15, rest: 90),
        Item(key: "leg_extension", sets: 2, min: 12, max: 15, rest: 60),
        Item(key: "seated_calf_raise", sets: 3, min: 12, max: 15, rest: 60),
        Item(key: "cable_crunch", sets: 3, min: 10, max: 15, rest: 60)
    ])
    private static let day9 = Day(name: "推日 B Push", parts: "胸・肩・三頭", items: [
        Item(key: "incline_chest_press", sets: 3, min: 8, max: 12, rest: 120),
        Item(key: "db_shoulder_press", sets: 3, min: 8, max: 12, rest: 90),
        Item(key: "cable_fly", sets: 3, min: 12, max: 15, rest: 60),
        Item(key: "lateral_raise", sets: 4, min: 12, max: 20, rest: 60),
        Item(key: "cable_triceps_ext", sets: 3, min: 10, max: 15, rest: 60),
        Item(key: "overhead_triceps_ext", sets: 2, min: 10, max: 15, rest: 60)
    ])
    private static let day10 = Day(name: "拉日 B Pull", parts: "背・後三角・二頭・腹", items: [
        Item(key: "pull_up", sets: 3, min: 8, max: 12, rest: 120),
        Item(key: "cable_row", sets: 3, min: 10, max: 12, rest: 90),
        Item(key: "straight_arm_pulldown", sets: 2, min: 12, max: 15, rest: 60),
        Item(key: "rear_delt_cable_fly", sets: 3, min: 15, max: 20, rest: 60),
        Item(key: "cable_curl", sets: 3, min: 10, max: 15, rest: 60),
        Item(key: "ab_wheel", sets: 3, min: 8, max: 12, rest: 60)
    ])

    static let all: [Program] = [
        Program(daysPerWeek: 2, subtitle: "全身 A、B 輪替，每個部位一週練兩次", days: [day0, day1]),
        Program(daysPerWeek: 3, subtitle: "上半身、下半身＋腹、全身輪替，每個部位一週練兩次", days: [day2, day3, day4]),
        Program(daysPerWeek: 4, subtitle: "推、拉、腿、上半身輪替，練完自動換下一天", days: [day5, day6, day7, day2]),
        Program(daysPerWeek: 5, subtitle: "推、拉、腿、上半身、腿＋腹輪替，建議練完腿日休一天", days: [day5, day6, day7, day2, day8]),
        Program(daysPerWeek: 6, subtitle: "推、拉、腿各練兩次，每個部位一週練兩次", days: [day5, day6, day7, day9, day10, day8])
    ]
}

/// 菜單庫裡單日菜單的類型（依名稱，其次依部位判斷）
enum MenuType: String, CaseIterable, Identifiable {
    case push = "推", pull = "拉", legs = "腿", upper = "上半身", full = "全身", other = "其他"

    var id: String { rawValue }
    var rank: Int { Self.allCases.firstIndex(of: self) ?? 99 }

    static func of(_ name: String, parts: String = "") -> MenuType {
        for s in [name, parts] {
            if s.contains("推") { return .push }
            if s.contains("拉") { return .pull }
            if s.contains("上半身") { return .upper }
            if s.contains("腿") || s.contains("下半身") { return .legs }
            if s.contains("全身") { return .full }
        }
        return .other
    }
}

extension BuiltInPrograms.Day {
    var totalSets: Int { items.reduce(0) { $0 + $1.sets } }
    var countLine: String { "\(items.count) 個動作・\(totalSets) 組" }
    var estimatedMinutes: Int {
        let seconds = items.reduce(0) { $0 + $1.sets * (45 + $1.rest) }
        return max(5, Int((Double(seconds) / 60 / 5).rounded()) * 5)
    }
    var preview: String {
        let names = items.compactMap { ExerciseCatalog.names[$0.key] }
        let head = names.prefix(3).joined(separator: "、")
        return names.count > 3 ? head + "…" : head
    }
}
