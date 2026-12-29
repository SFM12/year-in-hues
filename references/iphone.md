# Mac 连接 iPhone

只在用户授权的电脑、年份和照片范围内运行。工具使用 macOS ImageCaptureCore，不绕过锁屏，不需要 Apple ID 或密码。只连接一台设备，使用数据线，解锁并按系统提示选择信任。若只允许某个相簿，请改用用户导出的文件夹，本脚本无法按相簿授权。仅能看到手机向系统提供的文件，iCloud 优化存储可能导致部分原片不可用。

以下命令从 Skill 目录执行。需要 Xcode 命令行工具、Node.js 20+ 和 Chrome。使用全新的私有工作目录，放在代码库和同步盘外。不要把联系表送往云端模型，仅供本机查看。

~~~sh
umask 077
W=$(mktemp -d)
echo "$W"
YEAR=$(date +%Y)  # 指定年份时改为用户要求的年份
clang -fobjc-arc scripts/iphone.m -framework AppKit -framework ImageCaptureCore -o "$W/iphone"
"$W/iphone" list "$YEAR" > "$W/index.tsv"
wc -l "$W/index.tsv"
~~~

每行依次为本地选择 ID、宽、高、日期来源、格式。ID 包含日期和编码后的原文件名，仍属隐私。设备日期 device 不等同于 EXIF 拍摄日期。只读取目录不代表能取到原片。无设备、超时或拒绝访问时检查线缆与解锁状态，重新连线后重试一次。仍不可用则改为文件夹流程。不要更改系统安全设置。

按用户范围筛选 ID。下面只示范一个批次，默认跳过常见 PNG 截图，用户需要时保留。分批复核全年，避免默认只取最早几个月。

~~~sh
awk -F '\t' '$5!="png" {print $1}' "$W/index.tsv" > "$W/candidates.txt"
split -l 240 "$W/candidates.txt" "$W/batch-"
"$W/iphone" thumbs "$YEAR" "$W/batch-aa" "$W/thumbs-aa"
node scripts/contact.cjs "$W/thumbs-aa" "$W/review-aa"
~~~

由用户在本机依次查看 review-aa 中的编号图。编号对应该目录 ids.txt 的行号，从 1 开始。对 ab、ac 等实际存在的批次重复操作，记录批次和编号。对原片质量有疑问时保留替补。下面的 3、8 仅演示映射，实际改用入围行号，将各批次的结果合并到新文件中。

~~~sh
sed -n '3p;8p' "$W/review-aa/ids.txt" > "$W/selected.txt"
"$W/iphone" fetch "$YEAR" "$W/selected.txt" "$W/originals"
swift scripts/prepare.swift "$YEAR" "$W/originals" "$W/photos" > "$W/dates.tsv"
node scripts/render.cjs "$W/photos" "$W/draft"
~~~

每次 thumbs / fetch 接受 1–500 个不同 ID，目标目录必须不存在。返回非零状态请核对缺片，重新列目录并只重试缺失项，使用新目录。prepare.swift 生成最长边不超过 3600 像素的定向 JPEG 副本，不覆盖原片。它跳过 EXIF 年份冲突的图片，缺少日期的条目记为 unverified。严格年份任务只使用已验证项。若数量不足先补选。工作目录含原片、索引和预览，只把用户要求的成品复制到交付目录，告知临时材料位置。
