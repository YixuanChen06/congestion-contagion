# 拥堵是如何传染的？ · Congestion Contagion

一个纯前端交通可视化沙盒。沿着箭头看车流，再沿着瀑布图中的慢行色带观察拥堵怎样向上游扩散。切换节点可查看起报后 5 至 60 分钟的持久性基线误差。

![真实车速与持久性基线演示](docs/preview.png)

## 打开即用的观测

仓库已包含可直接部署的压缩矩阵。浏览器首次打开读取洛杉矶首周，另两个视图按需加载。无需后端、外部下载服务、模型权重或访问密钥。首次载入需要支持 DecompressionStream 的现代浏览器。

| 页面入口 | 数据内容 | 节点 | 5 分钟时间步 |
| --- | --- | ---: | ---: |
| LOS-LOOP 同期 | METR-LA 2012 年 3 月 1 至 7 日，保留缺测 | 207 | 2,016 |
| METR-LA | 洛杉矶全序列 | 207 | 34,272 |
| PEMS-BAY | 旧金山湾区全序列 | 325 | 52,116 |

**三个入口使用两套公开数据。** 第一项与第二项重叠。没有打包 T-GCN 原版 LOS-LOOP 的插值车速或邻接文件。所有内置数据均取自 Semin Kwak 的 [Zenodo v6 发布记录](https://doi.org/10.5281/zenodo.5724362)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。完整署名、研究引用、转换说明和原始文件校验值见[数据声明](public/DATA-LICENSE.md)。

## GitHub Pages

1. 在 GitHub 新建仓库。将本工程根目录下的内容提交到 main 或 master。确保仓库首页能看到 package.json、observations 和 .github/workflows/pages.yml。不要仅上传 ZIP，或多套一层文件夹。推荐使用 Git 客户端以保留隐藏目录。
2. 在仓库 Settings → Pages → Build and deployment → Source 中选择 **GitHub Actions**。仓库需要支持 Pages 并允许 Actions。使用内置令牌即可，无需设置个人访问令牌。
3. 首次推送会触发 Deploy traffic dashboard。如果在首次推送后才启用 Pages，在 Actions 中选择该工作流并点 Run workflow 或重新运行首次任务。之后推送到 main 或 master 将自动测试、构建、发布。网址见部署任务输出。

工作流只上传 dist，使用相对资源路径，支持仓库子路径。若 GitHub 环境要求批准部署，遵守仓库的审批设置。[GitHub 官方部署说明](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 本地运行

使用 Node.js 22.16 或更新的 22.x 和 npm。

```sh
npm ci
npm test
npm run dev
```

生产验证可运行 npm run build 和 npm run preview。构建前会检查五个 .bin 文件的内容摘要和大小。observations 目录是项目的一部分，不要删除或用 LFS 指针代替。

## 读图与交互

- 首页展示记录中间一周内正值覆盖率至少 90% 且慢行节点最多的时刻。慢行指正车速低于 40 mph。选择能展开较多邻点的慢行节点作为中心。这个挑选规则仅影响开场画面，不能用来估计全网典型拥堵水平。
- 点击路网节点、拖动瀑布图，或用空格播放和暂停。切换视图时保留各自的观测日、中心、焦点及时间。道路沿矩阵行到列的顺序连接，最多展开 28 个节点。节点编号是从 0 开始的列索引。时间为相对时间，按 288 行划分一天，末日按实际剩余行数显示。
- 速度筛选按当前焦点节点的起报车速分段。畅通为至少 58 mph，减速为 40 至不足 58 mph，拥堵为不足 40 mph。零值在图中留空，不进入误差统计。
- 持久性基线把起报时刻的车速复制到接下来的 12 步。每个步长与相应未来车速配对，日末不跨日。MAE 为绝对误差均值，RMSE 为平方误差均值的平方根。当前 MAE 只汇总该起点，筛选后的 MAE 汇总当日符合条件的有效配对。图表由浏览器实时计算。
- Shift 点击节点可注入临时降速，沿入边向上游扩散。红线表示干预后的速度，基线仍采用原始起点观测。点击提示清除干预。该功能是交互模拟，不是因果推断。
- 如持有获授权的原版 LOS-LOOP 文件，可点「导入数据」同时选择无表头的 los_speed.csv 与 los_adj.csv。也支持成对导入 metr_la_speed.npy 与 metr_la_adj.npy，或 pems_bay_speed.npy 与 pems_bay_adj.npy。形状按上表，邻接为节点数的方阵，NPY 为小端行优先 Float32。导入仅改变当前页面内存，移除后恢复内置数据。

## 数据复现与许可

如需独立复现，按[数据声明](public/DATA-LICENSE.md)下载四个同名文件放到仓库外。安装 Python 3 和 NumPy 后在项目根目录运行下列命令。正常部署无需 Python。

```sh
python3 scripts/convert.py /path/to/zenodo-v6
npm test
npm run build
```

脚本先核对发布记录校验值及节点顺序，仅从已核验的邻接文件中读取数值字节，不执行 pickle。构建按解压后的内容校验，避免不同 gzip 压缩器造成误报。

代码采用 [MIT](LICENSE)，数据采用 [CC BY 4.0](public/DATA-LICENSE.md)。依赖声明见 [THIRD-PARTY-NOTICES](public/THIRD-PARTY-NOTICES.txt)。
