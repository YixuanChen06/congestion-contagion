# 数据出处与许可 | Data attribution

内置观测及邻接矩阵的发布来源为 Semin Kwak (2020), **PEMS-BAY and METR-LA in csv**, v6, Zenodo, [doi:10.5281/zenodo.5724362](https://doi.org/10.5281/zenodo.5724362)。[记录与文件清单](https://zenodo.org/records/5724362)标明 [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/)。本项目的内置数据衍生文件沿用该许可。源代码的 MIT 许可不替代数据许可。

原始研究引用为 Yaguang Li, Rose Yu, Cyrus Shahabi, Yan Liu (2018), *Diffusion Convolutional Recurrent Neural Network: Data-Driven Traffic Forecasting*, ICLR. [DCRNN 项目](https://github.com/liyaguang/DCRNN)。

## 文件对应与修改说明

| Zenodo v6 文件 | 发布记录中的 MD5 | 本仓库 observations 下的文件 |
| --- | --- | --- |
| METR-LA.csv | 7c463fcbd28ecc6c9cd93e1ca120aaaa | metr_la_speed.bin、week_speed.bin |
| PEMS-BAY.csv | c8dea58987a5882e946217c22fdb8256 | pems_bay_speed.bin |
| adj_mx_METR-LA.pkl | 55996dfce3e39cc981e6e42e3f427da8 | metr_la_adj.bin |
| adj_mx_PEMS-BAY.pkl | 55d25daceac847312b7748c59ded6f77 | pems_bay_adj.bin |

保留原始数值矩阵的行列顺序，移除时间戳和传感器 ID 等标签，转成小端 Float32、NPY 编码并 gzip 压缩。浏览器用列索引标记节点，按每步 5 分钟构建相对时间轴。零速在展示与评分时作为缺测，未插值。车速与邻接按传感器顺序对应。路网只显示局部路径，位置和走向为拓扑示意。

**LOS-LOOP 同期**是 METR-LA 的前 2,016 行（2012 年 3 月 1 日至 7 日），使用同一 METR-LA 邻接矩阵。该视图与完整的 METR-LA 重叠，不是独立样本。它未包含 [T-GCN 数据目录](https://github.com/lehaifeng/T-GCN/tree/master/data)中的 los_speed.csv 或 los_adj.csv。该原版的再分发授权未确认。[LibCity 说明](https://bigscity-libcity-docs.readthedocs.io/en/latest/user_guide/data/raw_data.html#los-loop)提到原版处理了缺失值。若自行导入其他文件，请另行确认其使用权限。

## 分享与修改

保留上述作者、来源和许可链接，标明所做的改动，保留先前修改说明。不应暗示数据作者认可本项目。不得施加妨碍他人行使许可权利的额外限制。许可不提供担保，仅覆盖许可人有权授予的权利。参见 [CC BY 4.0 法律文本](https://creativecommons.org/licenses/by/4.0/legalcode)。

Data adapted from Semin Kwak (2020), *PEMS-BAY and METR-LA in csv*, v6, Zenodo, https://doi.org/10.5281/zenodo.5724362, licensed under https://creativecommons.org/licenses/by/4.0/. Adaptations include matrix extraction, removal of labels, conversion to float32, a seven-day METR-LA slice and gzip compression. No endorsement is implied.
