"use strict";

// Original practice readings in written Hong Kong Cantonese.
const studyArticles = [
  {
    id: "rainy-morning",
    title: "雨停之前",
    genre: "Narrative",
    focus: "Move a scene forward with time markers and concrete details.",
    paragraphs: [
      "嗰朝我啱啱行到巴士站，就聽到車聲由街口傳過嚟。我以為趕得切，點知架車喺我面前閂埋門，慢慢駛走。雨水沿住遮邊滴落嚟，我低頭望一望，先發現對鞋已經濕晒。",
      "等緊下一班車嗰陣，有個阿婆行埋嚟，問我可唔可以借半邊遮。我挪開少少，佢就企過嚟。同一把遮底下，我哋由巴士幾時到，講到附近邊間麵包舖最早開門。原本覺得好漫長嘅十分鐘，傾吓傾吓就過咗。",
      "上車之前，阿婆同我講咗聲多謝。我坐低嗰陣，先留意到雨細咗好多。嗰朝我仍然遲到，但係諗返起嗰把遮，我記得最清楚嘅，係第一次同陌生人傾偈傾到唔捨得走。"
    ],
    notes: [
      ["點知", "dim2 zi1", "Signals a twist. Put it after what you expected to happen."],
      ["嗰陣", "go2 zan6", "At that moment. Use it after an action to place the next event in time."],
      ["先發現", "sin1 faat3 jin6", "Only then noticed. Save this for a detail the narrator discovers late."]
    ],
    register: ["等緊下一班車嗰陣，我哋傾咗一陣。", "等候下一班車時，我們聊了一會兒。"],
    prompt: "寫一次出門嗰陣遇到嘅意外。講清楚你本來有咩打算、後來發生咗咩事，同埋你最後記得最清楚嘅一個細節。",
    checklist: ["Set the scene with a time or place.", "Use 點知 or 後來 to introduce a change.", "End with a concrete detail that explains how you felt."]
  },
  {
    id: "neighborhood-bookshop",
    title: "街角嗰間書店",
    genre: "Description",
    focus: "Guide the reader through a place using position, sound, and texture.",
    paragraphs: [
      "轉入條窄巷，右手邊就見到一間細細嘅書店。門口冇大招牌，得一塊寫住「今日照常營業」嘅黑板。推開道門，門頂粒鐘仔叮一聲，好似提醒入嚟嘅人，行慢兩步都唔緊要。",
      "近門口嗰排書架擺滿舊雜誌，紙邊有啲泛黃。再行入去，牆邊有張木枱，枱面放住一疊未執好嘅書。店主揭書嗰陣特別輕手，靜到連街外有人拉開鐵閘都聽得見。",
      "我最鍾意坐喺窗邊。下晝嘅光斜斜噉照落書頁，隔住玻璃仲睇到對面間茶餐廳嘅人出出入入。坐喺度，我可以睇書，又可以望吓條街點樣過日子。"
    ],
    notes: [
      ["右手邊", "jau6 sau2 bin1", "On the right. Establish a viewpoint before describing the details."],
      ["再行入去", "zoi3 haang4 jap6 heoi3", "As you walk farther in. Move the reader to the next part of the space."],
      ["靜到", "zing6 dou3", "So quiet that. Show the effect of the quiet through a small sound."]
    ],
    register: ["推開道門，就聽到粒鐘仔叮一聲。", "推開門，便聽見小鈴鐺響了一聲。"],
    prompt: "揀一個你熟悉嘅地方，由入口開始寫。寫低兩樣見到嘅嘢同一種聽到嘅聲，再解釋你點解特別記得嗰度。",
    checklist: ["Describe the place in the order a visitor would see it.", "Include at least one smell, sound, or texture.", "Pick one detail that shows why the place matters to you."]
  },
  {
    id: "phones-in-class",
    title: "上堂應唔應該用手機？",
    genre: "Argument",
    focus: "State a position, acknowledge a counterargument, and give a workable rule.",
    paragraphs: [
      "有人覺得上堂用手機一定會分心，亦有人覺得手機查資料好方便。我贊成上堂有限度噉用手機。重點係老師同同學要先講清楚，幾時可以用、用嚟做咩。",
      "譬如做小組討論嗰陣，同學可以用手機查生字，或者搵一張圖支持自己嘅講法。不過，通知一彈出嚟，人就好容易順手撳入去睇。就算本來只係想查一個字，都可能錯過其他人講嘅重點。",
      "所以我會建議將一堂課分做兩種時間：查資料嗰陣可以拎手機出嚟，聽同學發言嗰陣就收返埋。咁做既保留咗手機嘅用處，亦照顧到需要專心聽人講嘢嘅時候。"
    ],
    notes: [
      ["我贊成", "ngo5 zaan3 sing4", "I support. State your position before explaining your reasons."],
      ["譬如", "pei3 jyu4", "For example. Introduce a situation that supports your point."],
      ["不過", "bat1 gwo3", "However. Acknowledge a genuine limitation before proposing a response."]
    ],
    register: ["聽同學發言嗰陣，就將手機收返埋。", "聆聽同學發言時，應先把手機收起來。"],
    prompt: "你覺得圖書館應唔應該劃出一個可以傾偈嘅區域？先表明立場，再提出一個反對理由，最後寫一個具體做法。",
    checklist: ["State a clear position in the opening.", "Give an example and address one counterargument.", "Finish with a rule or action someone could actually follow."]
  },
  {
    id: "learn-new-characters",
    title: "點樣記住一個新字？",
    genre: "Explanation",
    focus: "Explain a method in steps and show what to do when it fails.",
    paragraphs: [
      "見到一個唔識寫嘅字，我會先搵一個自己平時會用嘅詞語。例如想記住「議」字，就可以由「會議」入手。擺喺熟悉嘅詞語入面，個字就有個用得着嘅場景。",
      "跟住，我會拆開個字嚟睇。「議」左邊係言字旁，右邊係「義」。睇清楚兩邊點樣放，再跟筆順寫一次。寫完之後，我會遮住個字，由頭寫多一次，睇吓自己係咪真係記得。",
      "如果寫錯，我會對返原字，圈出自己寫錯嘅位置。可能係漏咗一筆，亦可能係筆順調轉咗。隔一日再用同一個詞語試吓，睇吓上次寫錯嗰部分今次有冇寫啱。"
    ],
    notes: [
      ["由……入手", "jau4 … jap6 sau2", "Start with a specific example before explaining the method."],
      ["跟住", "gan1 zyu6", "Next. Use it when introducing a new step."],
      ["如果", "jyu4 gwo2", "If. Explain what to do when the first attempt goes wrong."]
    ],
    register: ["寫完之後，遮住個字再寫多一次。", "寫完後，把例字遮起，再默寫一遍。"],
    prompt: "寫一個你自己用過嘅溫習方法。分三步講清楚，每一步寫埋做法同原因，最後講如果失手可以點改。",
    checklist: ["Name the goal before listing the steps.", "Explain why at least one step helps.", "Describe how to check whether the method worked."]
  },
  {
    id: "team-reflection",
    title: "趕住交功課嗰一晚",
    genre: "Reflection",
    focus: "Connect what happened with an insight and a change in behavior.",
    paragraphs: [
      "上次做小組功課，我負責將大家寫好嘅部分合埋一齊。我以為自己早啲做完嗰份就得，點知去到交功課前一晚，先發現兩個人用咗唔同嘅方法計同一個數。大家逐段對資料，差啲趕唔切。",
      "事後諗返，問題早幾日已經出現。開會嗰陣，我哋分好工就各自開始做，冇用同一個例子試吓。嗰晚改格式只係用咗十幾分鐘，最花時間嘅反而係搞清楚每份結果點樣計出嚟。",
      "下次一開始，我會提議大家先做一個細例子，對清楚定義同計法。做到一半，再互相睇一次。咁就算有唔同意見，我哋都有時間傾，唔使等到最後先發現原來大家一路都喺度做緊唔同嘅嘢。"
    ],
    notes: [
      ["事後諗返", "si6 hau6 nam2 faan1", "Looking back. Move from recounting what happened to interpreting it."],
      ["反而", "faan2 ji4", "Contrary to expectation. Point out what mattered more than you first thought."],
      ["下次", "haa6 ci3", "Next time. Turn your reflection into a specific change."]
    ],
    register: ["事後諗返，我哋應該先對清楚個計法。", "事後回想，我們應先確認計算方法。"],
    prompt: "寫一次你以為準備好晒、到最後先發現有問題嘅經歷。講清楚你點樣發現問題，同埋下次會做邊一件事去改善。",
    checklist: ["Describe what you expected and what actually happened.", "Identify one cause using evidence from the experience.", "Name a concrete step you will take next time."]
  },
  {
    id: "market-review",
    title: "第一次行週末市集",
    genre: "Review",
    focus: "Evaluate an experience using examples and a recommendation for a specific reader.",
    paragraphs: [
      "星期六我去咗一個細型市集。入場之後，我由入口行到最入面，大概十分鐘就行晒。檔口唔算多，有人賣自己整嘅陶器，亦有人擺低幾箱二手書，畀人慢慢揀。",
      "我最鍾意嘅係檔主肯花時間講解。有個檔主拎起一隻杯，指住杯底一道淺淺嘅痕，話畀我聽佢點樣修坯。不過，場地中間條路比較窄，有人停低影相，後面嘅人就要側身先行得過。",
      "如果你想睇吓本地手作，同檔主傾兩句，我覺得值得去。想慢慢揀書嘅話，可以早少少到。我走嗰陣門外已經排緊隊，入面有啲檔口亦開始執嘢。"
    ],
    notes: [
      ["唔算多", "m4 syun3 do1", "There aren’t that many. Use it for a measured description."],
      ["比較窄", "bei2 gaau3 zaak3", "Relatively narrow. Follow an evaluation with something you observed."],
      ["值得去", "zik6 dak1 heoi3", "Worth visiting. Say which readers would benefit and why."]
    ],
    register: ["想慢慢揀書嘅話，可以早少少到。", "如果想慢慢挑選書籍，可以早一點到達。"],
    prompt: "評價一間你去過嘅餐廳、一場展覽，或者一本書。寫一個值得推薦嘅地方、一個可以改善嘅地方，再講適合邊類人。",
    checklist: ["Give enough context for someone new to the place, book, or event.", "Support a positive and a negative point with details.", "Make your recommendation specific to a type of reader."]
  }
];
