# 年色 · Year in Hues

**把这一年，按颜色排列。** 给 Codex、WorkBuddy 和 DSHarness 的年度照片 Skill。连接手机，告诉 Agent 哪一年、哪些瞬间要留，再用选片台微调。

[项目主页](https://year-in-hues.github.io/) · [在线选片台](https://year-in-hues.github.io/#studio) · [下载 Skill](https://github.com/SFM12/year-in-hues/releases/latest/download/year-in-hues.zip) · [离线项目页和选片台](https://github.com/SFM12/year-in-hues/releases/latest/download/index.html) · [发布说明](https://github.com/SFM12/year-in-hues/releases/latest)

![年色项目页，36 张 AI 生成样片](preview.png)

## 推荐用 Agent 制作

下载并解压 Skill 包，保留 year-in-hues 目录结构。选择一种方式安装。

| Agent | 安装方式 |
| --- | --- |
| [Codex](https://developers.openai.com/codex/skills/) | 复制到 ~/.agents/skills/year-in-hues/，重新启动 |
| [WorkBuddy](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market) | 打开「技能 → 添加技能 → 上传技能」，导入本地 ZIP 并启用 |
| [DSHarness](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-filesystem/README.md) | 复制到 ~/.dsh/skills/year-in-hues/，重新启动 |

> 用 year-in-hues 帮我做今年的年度色彩九宫格。先检查连接的手机，按年份筛选，先看缩略图，只取入围原片。减少重复场景，检查裁切和水平线，按冷暖渐变排版，给我预览和高清图。

**手机直连目前为实验功能，适用 Mac + iPhone。** 需要可执行本机命令的桌面 Agent、Xcode 命令行工具、Node.js 20+ 和 Chrome。用数据线连接并解锁，按系统提示信任电脑。Agent 按[直连说明](references/iphone.md)读取目录、制作编号联系表、按清单提取原片并生成 JPEG 副本。不会删除手机照片。严格筛选年份时要复核 EXIF。其他系统、Android 或无法直连时，先把选定照片导入本地文件夹。

**把预览交回给 Agent**　打开离线 HTML，进入选片台，选入同一批照片副本，点「导入清单」选择 plan.json。调好后点「保存清单」，让 Agent 使用新清单导出。建议候选放在同一层目录且文件名唯一。清单含私人文件名，不要公开。

不想安装 AI 工具也可免费使用离线选片台。网页版无需联网处理、账号或 API Key。Agent 模型可能另行计费，使用云端模型看图前需确认隐私范围。示例均为 AI 生成的虚构风景。

## 手动使用选片台

1. 在手机或电脑相册里先按年份选片。想做满版，建议选 120–300 张，混合晴天、夜景、绿植、街景和暖色灯光。先剔除聊天记录、证件和不想公开的人像。
2. 打开项目页进入「选片台」，点击「选择照片」，一次选入整批。可以先点「试用示例」熟悉操作。重新导入会替换当前内容。离线使用时，下载 index.html，在电脑浏览器双击打开即可。
3. 点小图移动裁切、微调水平角度、交换或从候选中替换。先锁定想保留的照片，再点「重新选片」。切换布局会解除锁定。调色滑到 0 保留原色，默认 40，过强时留意肤色和白墙。
4. 点「打包九张 ZIP」。解压，按 **01 → 09** 逐行发布。总览单独保存，方便检查整体彩色过渡。选框、编号和文件名不会印在照片上。

| 可用张数 | 每张大图的排布 | 入选 |
| --- | --- | --- |
| 9–35 | 单图方裁 | 9 |
| 36–80 | 2 列 × 2 行 | 36 |
| 81–107 | 3 列 × 3 行 | 81 |
| 108 及以上 | 3 列 × 4 行横照 | 108 |

自动布局选择能填满的最大规格。手动选规格后点「重新选片」。每张大图可选 900、1800、3600 像素，支持 JPG 或 PNG。大尺寸不会恢复原图没有的细节。手机内存紧张时先用 1800 JPG，或在电脑导出。优先使用 JPEG、PNG 和 WebP。HEIC、AVIF 依赖浏览器，不能读取时请导出 JPEG 副本。

## 照片怎么选

工具在缩略图上估计色相、亮度、边缘细节和分辨率，降低疑似截图和构图相近照片的优先级，再交换位置改善九组色彩匹配。相同输入通常得到相同排列。选片只比较画面像素，不能保证识别所有重复场景或判断谁是你。数量刚好时，所有可用照片都会入选。

校平是手动的。水面向右下倾时，角度往负数方向调。旋转后会放大裁切以免露出黑角。横竖构图差异大时，用位置滑块保留眼睛、耳朵和建筑顶部。滑块仅在该方向有多余裁切空间时生效。

## 用 Codex 帮你精修

可以直接对 Agent 说：

> 用 $year-in-hues 把我指定的年度相册做成 9 张渐变拼图。少放重复风景，多留生活细节。保留我选的宠物照和人像，检查水面倾斜和裁切。先出预览，再给我高清 JPG。

> 只换第 7 张最后一排左边那格。右边的人像保留，其他照片位置不变。把调色降到 25。

Skill 负责复核与迭代，批处理需要 Node.js 20+ 和 Chrome。AI 工具可能另有费用，图片交给 AI 复核时受其数据设置约束。只希望本机处理时，使用离线网页，不向 AI 发送照片。

## 批量导出与测试

在压缩包解压后的目录运行。准备一个只含候选照片的目录，输出必须使用新目录并放在照片目录之外。子目录会递归读取，隐藏文件及符号链接会跳过。请先自行筛选年份。

~~~sh
npm ci --ignore-scripts
npm test
node scripts/render.cjs "../photos" "../output-1"
node scripts/render.cjs "../photos" "../output-2" "../output-1/plan.json"
~~~

没有 Chrome 时运行 npx playwright install chromium，然后设置环境变量 HUES_BROWSER 为 chromium。Edge 用户可设为 msedge。运行时使用本地浏览器加载本地 HTML。

第一次导出会生成 photos.zip、overview.jpg 和 plan.json。修改清单后再执行第二条导出命令。清单中 slots 按大图编号、格内逐行排列。替换时保留条目数量，修改相对文件名。示例条目如下。

~~~json
{"key":"trip/lake.jpg","x":50,"y":35,"rotate":-1.2}
~~~

x 和 y 取 0–100，rotate 取 -10 到 10 度，正数顺时针。顶层 tone 为 0–100、format 为 jpg 或 png、size 为边长。切勿公开包含私人文件名的 plan.json。

## 隐私与许可

网页版不直接读取 USB 设备。网页没有分析脚本、外部字体、图片上传或远程处理服务。访问在线版时 GitHub Pages 会收到常规网页请求。关闭或刷新页面会丢失编辑状态。导出通过画布重新编码，不复制源照片的 EXIF。画面里的门牌、车牌或人脸仍然可见，发布前请检查。不要向公开 Issue 附上私人照片或清单。

代码遵循 [MIT](LICENSE)。你保留自己照片的权利。欢迎用合成示例提交问题或改进。
