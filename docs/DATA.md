# 数据与复现

日常维护以 `web/data.js` 为准。文件由 `window.DATA=` 和可解析的 JSON 组成。改动前复制出一份备份，保持条目顺序，避免重排 ID。地图相对位置参考[复旦大学基本建设处的邯郸校区校图](https://jijian.fudan.edu.cn/c9/cd/c43607a641485/page.htm)和[校园景观导览系统](https://view.fudan.edu.cn/)，树位和建筑细节只作课堂示意。

## 主要文件

| 文件 | 用途 |
|---|---|
| web/data.js | 364 条植物、25 个重点编号、来源列表与校园景点 |
| web/img | 25 张重点植物参考图，WebP 格式 |
| web/pano | 10 个站点，每个站点 6 面，共 60 张立方体图像 |
| web/surfaces | 12 个三维材质和天空资源，许可见 web/licenses.txt |
| web/scene.js | 地标位置由 campusPlan 定义。模型以光华楼为原点，X 与 Z 将校图估读值转换为场景坐标 |
| web/plan.js | 不支持 WebGL 时使用的地图轮廓快照。若修改建筑、道路或水岸，请一起更新 |
| web/cases.js | 已核对的预生成问答、向量检索对照和 CLIP 样本结果 |
| data/seed.sqlite3 | 初始库，含 364 条卡片及向量、813 个节点、925 条边、0 条手记 |
| tools/全景来源.json、tools/campus.json | 对照全景来源和校园景点名录 |

## 字段与关系

- `plants` 中 id 从 1 开始，name、alias、latin 分别为中文名、别名、学名，family、genus 为科与属，cat 为类别。
- loc 与 period 保存资料中的地点和物候。places、months 和 event 用于导览。page 为图志 PDF 页序。info 为条目说明。pair 指向可比较的植物。img 与 credit 指明参考图及来源。src 对应 sources 的数组下标。
- `featured` 控制导览重点植物。若增加重点条目，需同时检查图像、导览线路、地标和识图候选。样张留档不自动代表新增条目的识别效果。
- `node(k,kind,label)` 存实体。关系表 `edge(s,rel,t,source)` 包含起点、关系名、终点和证据来源。每个 `card.vec` 为 1024 个 float32。重新编辑对应检索文本会让旧向量失效。
- 手记写入各自的 `.local/flora.db`，静态网页使用浏览器存储。不要用 Git 合并两份 SQLite 文件。已审核的手记要成为团队共享知识时，应核对来源后修改数据文件，再提交代码。
- 数据包内的 plants.csv、node.csv、edge.csv 是便于阅读的导出副本，plants.json 保留完整结构。数据库为初始快照，后续改动以网页源码为准。

## 原始资料和实验

选用《复旦邯郸校区植物图鉴.xlsx》《复旦邯郸校区植物图志详解.docx》《复旦校园植物图志2015.pdf》整理知识。课程资料原件不在仓库中。需要重新提取时，把三份文件放在项目外同一目录并显式传给 prepare.py。对照输出和人工校订版后再决定替换哪些字段。

如需重跑 CLIP 或 Qwen 实验，参考 tools/clip_demo.py 和 tools/freeze.py。脚本要求本地模型目录和 CUDA 环境，可选依赖见 requirements-ai.txt。tests 下的原始生成结果可能有误，展示页面使用校订版本。模型权重、登录信息及个人手记未随包分发。

