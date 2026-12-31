# HrLink —— HR 保种硬链接

下载提交（DownloadAdded 事件）时命中 Hit&Run 的种子，自动改存到 HR 目录
并打 HR 标签；整理时按 HR 目录的 `transfer_type=link` 走硬链接，源文件留在
下载目录继续做种、不断种；非 HR 种子不受影响。

## 配套设置

- 整理目录新增一条 `HR-保种`：`download_path=/downloads/HR-未整理/`，
  `library_path=/downloads/影视中心（已整理）/`，`transfer_type=link`。
  电影/电视剧目录保持 `move` 不变，115 两个目录保持 `move` 不变。
- 清理脚本 `clean-hr-sources.sh`：HR 种子累计做种满 144 小时后删种子及文件。

## 行为

- 只处理配置里监听的下载器（默认 `qb`，即 8888 实例），保种/刷流下载器不碰。
- 命中 `hit_and_run` 才分流；分流时把保存目录的下载根换成 HR 目录（保留
  后面的分类子目录，如 `01-国产剧`），并追加 `HR` 标签。
- 分流带重试（种子刚提交时可能尚未进入下载器，最多等 60 秒）与校验；
  失败记日志、记分流记录并发通知。
- 分流记录存在插件数据 `diversions` 里（最近 20 条），详情页可见。
