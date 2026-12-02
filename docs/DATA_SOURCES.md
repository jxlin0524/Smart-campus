# 演示数据来源

## 脱敏门禁流水

大屏和 H5 的轨迹证据链使用 `src/mock/fixtures/real-access-events.json`。本批样本含 100 条流水、62 位匿名人员、21 个匿名通道。观察窗口为北京时间 2026-11-01 22:54:38 至 23:59:56。

| 字段 | 含义 |
| --- | --- |
| `person_alias` | 按本批原始记录的首次出现顺序分配的人员代号，如“人员P001” |
| `timestamp` | 门禁事件发生时刻，使用 ISO 8601 UTC 格式保存，界面按北京时间展示 |
| `location` | 本批样本内的通道代号，如“通道G01” |

在本地备有原始导出的情况下，可运行 `node scripts/prepare-access-events.mjs`，从 `data/raw/response(1).json` 的 `data.list` 重新生成该文件。脚本仅输出上表三个字段。原始文件留在 Git 忽略的 `data/raw/` 中。

## 模拟判定与处置

`src/mock/accessSampleBindings.ts` 将匿名人员与虚构学生一对一关联，仅用于演示。页面逐条标注真实流水与模拟事件的来源。归寝状态、置信度、预警和处置统计来自独立的 mock 数据；门禁流水仅用于轨迹展示及统计页的“真实样本概览”。
