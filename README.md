# 复旦草木志 · 双人开发版

[公开漫游](https://fudan-flora.yokipan77.chatgpt.site/)　｜　[公开代码仓库](https://github.com/yokipan77-gif/fudan-flora)　｜　[在线编辑](https://github.dev/yokipan77-gif/fudan-flora)　｜　[数据字典](docs/DATA.md)

这是复旦大学邯郸校区植物导览课程作品。公开站供体验。代码改动先在自己的电脑预览，合并到 GitHub 后仍需重新发布 Sites。

## 四季导览与观察

- 首页按设备当前月份推荐三站。点「规划路线」可选择一至五个地标，也可以从植物讲解页添加。一个地标保留一种代表植物，手动排序或用「减少折返」固定首站，枚举其余站点顺序，选取图上直线总长最短的组合。虚线只说明顺序，不能作为步行导航。
- 「植物图鉴」可搜索全部 364 条记录。按月份、观赏对象和地标筛选时，仅使用有导览标注的 25 种。可跨搜索选择两种植物，比较照片、科属、辨识特征、物候、地点和资料来源。收藏和一条自选路线保存在当前浏览器。
- 「问向导」可试“十一月二教看银杏”“六月曦园能看睡莲吗”“二月兰在哪里”。对照历史、景点名录与推荐位置，条件不符时只给查阅入口。只写季节时，以春 4 月、夏 7 月、秋 10 月、冬 1 月举例。没有实时花况监测。
- 「拍照识花」在浏览器内比较颜色与空间分布。使用本机服务并启用 Qwen3-VL 时，缩略图发送到本机模型。可点击候选查看原图，或并排比对前两项。结果不代表识别概率，示例照片的 CLIP 排名与实际上传分开显示。
- 「观察手记」支持导出个人 JSON。只有通过课堂模拟审核的观察会参与检索。按观察日期排序，可附加年月日和地点条件。浏览器和本机数据库独立存储，导出内容含昵称和地点，请自行保管。

## 第一次打开

1. 任何人都可以查看、下载或克隆代码。登录 GitHub 后，可在文件页点击铅笔图标修改文件，按提示创建个人副本（Fork），再提交合并请求（Pull Request）。也可以直接解压开发包。
2. 在 VS Code 或 Codex 中打开**包含 app.py 的整个目录**。安装 Python 3.10 或更高版本。在 Windows 双击 `start.bat`，或在该目录运行 `python -B app.py`。macOS 可将命令中的 python 换成 python3。
3. 程序只监听本机，自动打开带有 `?db=1` 的开发页面。修改网页文件后刷新页面即可。修改 Python 或数据文件后重启程序。按 Ctrl+C 结束服务。
4. 只需查看网页时可运行 `python -m http.server 8080 --bind 127.0.0.1 --directory web`，然后访问 http://127.0.0.1:8080/ 。该模式与公开站一样在浏览器保存自己的手记。

上面两种模式均无需 Ollama、密钥、Node.js 或模型权重。开发版只在本机有可用模型时调用。静态版使用图谱关系、中文词项检索及预先生成并校订的示例。不要把账号密码、API 密钥或登录文件发给对方。

## 分开写代码，同一个仓库合并

以下命令适用于已接受写入邀请的协作者。其他贡献者可先 [Fork 仓库](https://github.com/yokipan77-gif/fudan-flora/fork)，克隆自己的副本并新建工作分支。

仓库提供两个起始分支。地图同学用 `codex/map-scene`，知识库同学用 `codex/knowledge`。下面的示例由地图同学执行，另一人把分支名替换为自己的即可。

```bash
git clone https://github.com/yokipan77-gif/fudan-flora.git
cd fudan-flora
git switch codex/map-scene
git pull --ff-only
python -B app.py
```

| 分工建议 | 主要编辑位置 | 验收方式 |
|---|---|---|
| 三维与交互 | web/scene.js、map.js、guide.js、panorama.js、style.css | 比较二教、曦园和燕园的地图落点，检查手机竖屏 |
| 植物与问答 | web/data.js、cases.js、search.js、atlas.js、ui.js、know.py、agent.py | 查询桂花与女贞、银杏和曦园睡莲，再检查观察审核 |
| 共同处理 | web/index.html、demo.js、公开发布 | 先约定一人调整，另一人审查 |

提交时只添加自己改过的文件。下面以改动地图为例。

```bash
python -B tests/verify.py
python -B tools/build.py
git status --short
git add web/scene.js web/map.js
git commit -m "调整导览地标"
git push -u origin HEAD
```

在仓库的 Pull requests 页面新建合并请求，目标选 main，另一人看过并测试后合并。下一轮开工先同步主线。分支还存在时执行 `git fetch origin` 和 `git merge origin/main`。如果对方把已合并的分支删了，从最新 main 新建一个。解压包是快照，后续版本建议从 GitHub 克隆，改过的文件可以再复制过去。

## 需要两个人同时改同一份文件

两人用 VS Code 安装推荐的 Live Share 扩展。由一人打开这个项目文件夹，点击 Live Share 登录，私下把会话链接发给同学。另一人加入后可以一起改文件。由主持人提交这次修改即可。结束后关闭会话。建议仅共享本项目，不共享终端写权限。详见 [Microsoft 协作说明](https://learn.microsoft.com/en-us/visualstudio/liveshare/quickstart/share)。

## 检查、导出和发布

| 命令 | 结果 |
|---|---|
| `python -B tests/verify.py` | 在临时副本验证 364 个向量、两跳关系、时令和审核。安装 Node.js 后也会对照网页和本机服务的问答结果 |
| `node tests/guide.test.js` | 可选，使用 Node.js 18 以上检查脚本语法、全年路线、筛选、排序与本地缓存恢复 |
| `python -B tools/build.py` | 生成 dist/public 静态网页和 dist/offline.html 双击版 |
| `python -B tools/export_data.py` | 生成 dist/flora-data.zip，含参考图、材料、初始数据库与 CSV |
| `python -B tools/prepare.py 资料目录` | 可选。把原始资料重新抽取到 .local/extracted，需安装 requirements-extract.txt 中的依赖 |

提交前不要把 .local、dist、个人运行库、资料原件、凭据或整个上级工作区加入 Git。若要更新公开链接，在合并后的版本构建 dist/public，由站点所有者发布到原 Sites 项目。仓库没有自动向公网发布的操作。仅在课程学习和演示范围内使用影像与资料。

