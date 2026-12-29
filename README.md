# 年色 · Year in Hues

**年度照片色彩九宫格**。在电脑上从手机或文件夹选照片，自动去重、轻微校平、分色排版，导出 9 张朋友圈拼图。

[项目主页](https://year-in-hues.github.io/) · [在线选片台](https://year-in-hues.github.io/#studio) · [下载 Skill](https://github.com/SFM12/year-in-hues/releases/latest/download/year-in-hues.zip) · [离线项目页和选片台](https://github.com/SFM12/year-in-hues/releases/latest/download/index.html) · [发布说明](https://github.com/SFM12/year-in-hues/releases/latest)

![年色项目页，108 张 AI 生成样片](preview.png)

## 推荐用 Agent 制作

打开[使用指南](https://year-in-hues.github.io/#install)，点「复制指令」，粘贴到电脑上能运行本机命令的 AI 助手。默认做今年，照片来源自动识别。也可直接复制下面这段。

~~~text
请用年色制作今年的朋友圈九宫格。若未安装，请从 https://github.com/SFM12/year-in-hues/releases/latest/download/year-in-hues.zip 下载并解压，在本机按 SKILL.md 操作。优先检查 USB 连接的 iPhone 或安卓手机，未连接时让我选择本机照片文件夹。仅在本机处理，不上传照片、缩略图或清单，不改原片。优先选 108 张，兼顾光影、构图和生活细节，减少重复场景。轻微校平，按蓝绿到橙红渐变等距排版，保存总览和 9 张高清 JPG。无法运行时请带我打开 https://year-in-hues.github.io/#studio 自己选片。
~~~

![粘贴指令，连接手机或选择文件夹，预览并保存](guide.png)

| 选择助手 | 官方下载或使用指南 |
| --- | --- |
| 国内用户推荐 | [腾讯 WorkBuddy](https://www.codebuddy.cn/downloads/) · [TRAE 国内版](https://www.trae.cn/download) · [豆包工作](https://www.doubao.com/download) |
| 有使用条件的用户推荐 | [Codex](https://openai.com/codex/) |
| 其他工具 | [Google Antigravity](https://antigravity.google/download/) · [Claude Code](https://code.claude.com/docs/en/quickstart) · [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness#readme) |

这段指令可以通用。能否下载、解压、执行脚本和读取设备取决于客户端与系统授权。首次使用可能需要准备依赖。下载失败可[手动下载](https://github.com/SFM12/year-in-hues/releases/latest/download/year-in-hues.zip)，解压后让助手读取本地 SKILL.md。只能聊天时，直接使用选片台，不要把照片发给助手。

**USB 读取为实验功能**。Mac + iPhone 用原生读取器。安卓可用普通 USB 文件传输，或在明确授权后用 ADB。Windows + iPhone 通过系统照片应用导入。见[手机接入与排错](references/usb.md)。需要完全断网时提前下载 index.html，直接用选片台。

[分步提示词与失败恢复](references/workflow.md) · [iPhone 分批读取](references/iphone.md)

**把预览交回给 Agent**　打开离线 HTML，进入选片台，选入同一批照片副本，点「导入清单」选择 plan.json。调好后点「保存清单」，让 Agent 使用新清单导出。建议候选放在同一层目录且文件名唯一。清单含私人文件名，不要公开。

不想安装 AI 工具也可免费使用离线选片台。网页版无需联网处理、账号或 API Key。Agent 模型可能另行计费，第三方客户端的对话可能联网，切勿上传照片、清单和私人路径。示例均为 AI 生成。

## 手动使用选片台

1. 进入[选片台](https://year-in-hues.github.io/#studio)，点「导入我的照片」或「导入文件夹」。选同一年的本地照片，至少 9 张，建议 120–300 张。自己的照片会替换全部样片。
2. 图库默认全选。点缩略图取消不想用的照片，也可以点「清空勾选」重新选。想先去重就点「智能挑选」。底部会显示入选和备选张数。
3. 点底部「按颜色排 … 张」。在「朋友圈预览」切换深浅色检查效果。想调整时点「返回调图」，点一张小图就能换片、校平、调色或锁定。想重新选就点「返回图库」。
4. 点「下载 9 张图」，解压后按 **01 → 09** 逐行发布。选框、编号和文件名不会印在照片上。清单只记录排版和选择，恢复时需重新导入相同的本地文件。

![选片台图库，全选、清空、智能挑选和按颜色排版](gallery.png)

| 可用张数 | 每张大图的排布 | 入选 |
| --- | --- | --- |
| 9–35 | 单图方裁 | 9 |
| 36–80 | 2 列 × 2 行 | 36 |
| 81–107 | 3 列 × 3 行 | 81 |
| 108 及以上 | 3 列 × 4 行横照 | 108 |

自动布局选择能填满的最大规格。手动改变规格会立即重排，切换规格前请保存清单。每张大图可选 900、1800、3600 像素，支持 JPG 或 PNG。大尺寸不会恢复原图没有的细节。手机内存紧张时先用 1800 JPG，或在电脑导出。优先使用 JPEG、PNG 和 WebP。HEIC、AVIF 依赖浏览器，不能读取时请导出 JPEG 副本。

## 朋友圈预览和调色

首页可切换深浅背景。选片台点击「朋友圈预览」即可使用自己的照片、头像、昵称和文案模拟发布。点「返回调图」继续编辑。界面仅作模拟，不会发布到微信。头像、昵称和文案不会保存到清单、总览或九张成品。背景切换只改变总览的大图间隙。

在选片台第 2 步分别选配色和方向，旁边的九格色块表示目标色。切换时保持当前入选照片及锁定格。照片本身的颜色会影响最终效果。想从更多候选重新挑选时，再点「重新排列」。

- 配色 palette 可用 classic 蓝绿橙红、sunset 日落晚霞、sea 森林海岸、autumn 金秋枫叶、night 蓝紫霓虹。
- 方向 direction 可用 down 从上到下、up 从下到上、right 从左到右、left 从右到左、diag 左上到右下、back 右下到左上、snake 蛇形、ring 中心向外。
- 点击小图，先试「匹配本格色调」，再调单张的色温 warmth、饱和度 saturation、亮度 exposure（整数 -40 至 40）、匹配强度 match（整数 0 至 100）。「重置单张调色」保留整组渐变。完全恢复原色需将整组渐变调到 0 并重置单张调色。

批处理可传入只含设置的 JSON，例如 `{"palette":"sunset","direction":"right","tone":35}`。已有 slots 时严格沿用清单位置和单图参数。要保留选片而更改布局，请在网页导入清单后切换配色，保存新清单。


## 朋友圈间距

默认使用「横竖等距 · 推荐」。108 张模式下，每张 3600 × 3600 的大图内放 3 列 4 行横图。小图为 1056 × 738，横竖间隔都是 216 像素，四边不额外留白。总览按同样比例模拟九张大图之间的空隙。可切回旧版宽间距、中等或紧凑布局。

预览可切深色或浅色，九张大图间的背景仅用于模拟，微信实际间隔随客户端变化。请解压 ZIP 按 01 到 09 发出，别把总览当成九张成品。清单 spacing 使用 balanced、film、medium 或 compact。未指定间距的旧选片清单按紧凑模式恢复。

## 照片怎么选

工具在缩略图上估计色相、亮度、边缘细节和分辨率，降低疑似截图和构图相近照片的优先级，再交换位置改善九组色彩匹配。相同输入通常得到相同排列。选片只比较画面像素，不能保证识别所有重复场景或判断谁是你。数量刚好时，所有可用照片都会入选。

近水平长边明显时尝试小角度自动校平，可能误判，可手动复位。水面向右下倾时，角度往负数方向调。旋转后会放大裁切以免露出黑角。横竖构图差异大时，用位置滑块保留眼睛、耳朵和建筑顶部。滑块仅在该方向有多余裁切空间时生效。

## 让助手继续调整

可以直接对 Agent 说：

> 用 $year-in-hues 把我指定的年度相册做成 9 张渐变拼图。少放重复风景，多留生活细节。保留我选的宠物照和人像，检查水面倾斜和裁切。先出预览，再给我高清 JPG。

> 只换第 7 张最后一排左边那格。右边的人像保留，其他照片位置不变。把调色降到 25。

Skill 负责复核与迭代，批处理需要 Node.js 20+ 和 Chrome。本地批处理无需模型 API。照片仅供本地复核。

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
