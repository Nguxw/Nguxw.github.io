/* 游戏清单。主页的游戏栏目、列表页 /play/ 和游玩页 /play/<slug>/ 都从这里读，按日期从新到旧排。

   加一个游戏：
   1. 游戏放在自己的仓库，用 GitHub Pages 发布到 nguxw.github.io/<仓库名>/
   2. 封面放进 play/covers/，16:9，建议 1280 × 720
   3. 在下面的 [ ] 里加一条，提交推送。不用建页面，也不用跑脚本

   {
     slug: "repo-name",               // 仓库名，大小写要一致；不能叫 play、notes、assets、tools
     date: "YYYY-MM-DD",
     title: "名字",
     title_en: "Name",
     summary: "一句话介绍",
     summary_en: "One line about it",
     cover: "repo-name.webp",         // play/covers/ 里的文件名

     // 以下可选
     about: "游玩页上的简短介绍，不写就用 summary",
     about_en: "A short introduction for the play page",
     controls: [                      // 键盘和鼠标怎么玩
       { key: "空格", key_en: "Space", action: "做什么", action_en: "What it does" }
     ],
     touch: [                         // 手机上怎么玩，写法同上
       { key: "点按", key_en: "Tap", action: "做什么", action_en: "What it does" }
     ],
     ratio: "16 / 9",                 // 画面比例固定的游戏才写；不写就铺满可用的空间
     scroll: true                     // 游戏页面本身需要上下滚动时才写
   }

   英文字段（_en）不写就显示中文。
   推送前想先看游玩页：在仓库根目录开本地服务器，打开 /404.html?game=<slug> */
window.GAMES = [
];
