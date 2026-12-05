# 03 · 访客演示 MVP 产品需求文档（PRD）

**版本：** 0.1，待产品负责人签收  
**日期：** 2026-12-04（Australia/Brisbane）  
**角色：** 产品经理；岗位负责人，具体人员未指定  
**交付对象：** 设计、工程、内容、QA  
**权威边界：** 本文件把现有批准范围变成可交接、可追踪的交付清单，不修改[根目录 V0.1 产品规范](../../Product_Specification_v1.0.md)。遇到学习流程、帮助证据、完成判定或范围冲突，按规范 §0 更新规范或取得明确产品决策后再实施。

## 1. 决策摘要与阶段关口

**建议的下一交付：** 按[批准的演示决策 0005](../decisions/0005-portfolio-demo-scope.md)完成一个可分享给招聘方的、从私有 GitHub 仓库部署的 **Vercel 免登录访客演示**。它应让陌生人亲自走通“题意分析→编程逻辑→普通 Python→真实浏览器内执行→反馈/复盘”，并诚实呈现本机保存、导出和删除。演示不是完整公开 V0.1，也不能声称 UQ 官方采用、已证明学习成效或跨设备同步。

**MVP 词义：** [界面蓝图](../../README_PRODUCT_BLUEPRINT.md)把可点击的静态/模拟界面称为“界面 MVP”；本 PRD 的 **交付 MVP** 是可运行的访客产品演示，其 Run/Stop/Trace 和数据状态必须真实。两者可以并行评审，但模拟界面不能替代本 PRD 的演示验收。[公开 V0.1 发布门槛](../release-readiness.md)又是更大的一层。

**阶段关口：unverified。** 决策 0005 已批准演示的目标和范围，规范已给出行为合同；但本 PRD 本身尚无产品负责人签收，Vercel 项目/部署证据未确认，真实 UQ 学生研究及线上基线缺失。最小下一步：产品负责人签收下表的演示范围与例外；确认 Vercel 项目访问；工程和 QA 在实际预览 URL 上执行[部署检查](../demo-deployment.md)并记录 commit、浏览器、时间与结果。未满足时只称“待部署演示 PRD”，不称可公开发布版本。

## 2. 已知输入、假设与不作承诺的部分

| ID | 已知事实 / 开放问题 | 来源、日期/版本及限制 |
| --- | --- | --- |
| I-01 | 项目是初学者 Python 学习网站；现行 V0.1 目标用户为澳大利亚大一 CS/软件工程新手，核心是把英文题意转成逻辑、代码与可解释的运行。 | [规范](../../Product_Specification_v1.0.md) v1.0，2026-10-04，§1–4；内部产品假设，未有目标学生验证。 |
| I-02 | 用户指定希望面向 UQ 需要学习编程的学生；是否为客户/合作或扩大到所有专业尚未决定。 | 本轮及前轮用户输入，2026-12-04；[UX 需求](../discovery/ux-user-needs.md) v0.1，参与者 0。不能冒称 UQ 官方产品。 |
| I-03 | 演示下一步仅访客/本机与浏览器运行；私有 GitHub 仓库、用户自己的 Vercel 账户，项目/权限未确认；Supabase 不配置。 | [决策 0005](../decisions/0005-portfolio-demo-scope.md)，2026-12-04；授权范围，不等于已部署。 |
| I-04 | 公开 V0.1 仍需要可选账户/托管验证、隐私/法律审查、真实新手试用和 AC-01–30 证据。 | [规范](../../Product_Specification_v1.0.md) §23/25、[发布状态](../release-readiness.md) 2026-12-04；演示通过不继承这些通过状态。 |
| I-05 | 现有代码/本地自动化曾通过 1,414 单测、314 Chromium E2E 和 5 浏览器烟测；未确认线上访问、真实用户分位性能和学习转化。 | [发布状态](../release-readiness.md) 2026-12-04；本 PRD 未重跑测试，旧记录是工程线索而非当前发布证明。 |
| I-06 | 业务目标、预算/进度/人员、品牌规范、运营主体/隐私邮箱、正式 KPI/阈值均未提供。 | [业务需求](../discovery/business-requirements.md)、[数据基线](../discovery/data-baseline.md)、[合规清单](../discovery/compliance-constraints.md) v0.1，2026-12-04；不可填造数字。 |

**工作假设：** 求职作品演示的主要受众是收到链接的招聘方，其看到的仍是面向编程新手的产品；这不是 UQ 学生采用的商业基线。英语界面、桌面/笔记本优先和现有确定性教学规则保持不变，直到有研究和产品决定。设计可改善视觉层级与措辞，但不能以“专业工具感”为由隐藏首遇结构、挪走 Hint/Next Step 或把普通 Python 改成必填代码槽位。

## 3. 用户任务、场景与业务规则

### 3.1 访客主场景

1. **首次进入（目标：开始不受注册阻碍）。** 招聘方/新手打开链接，看懂产品的学习目标，至多两次动作进入一项有意义互动；首遇新模式先看到问题结构或明确第一问。关联规范 AC-01/02、[UX T-01/03](../discovery/ux-user-needs.md)。
2. **完成短任务并进入工作台（目标：从思考到写代码）。** 会话遵循作者先修和形式变化；标准会话 10–15 项，同形式最多三次，恰好一项完整工作台。学习者能指出输入/处理/输出，看到计划与普通 Python 的关系。关联 AC-03–10、业务规则 BR-01/02/04。
3. **求助、运行、修正（目标：可信学习反馈）。** Hint 只显示作者提示；Next Step 最多处理一个语义步骤且可撤销；Run/Stop/Step Through 由浏览器 Worker 真实执行；功能结果与目标概念结果分别呈现。关联 AC-11–19、BR-05–08。
4. **中断与复盘（目标：信任与可继续使用）。** 访客看到本机保存/失败状态，刷新后能恢复可恢复内容；可导出/删除本机数据，结束后看到具体能力和下一动作。关联 AC-20–25、BR-09/10。

### 3.2 例外路径和不可变规则

| 触发 | 必须给用户的结果 | 来源/验收 |
| --- | --- | --- |
| 编辑器或 Pyodide 尚未加载/加载失败 | 题目/首步仍可读，运行状态清楚；失败可重试，不用假成功动效 | 规范 §20.2/20.4、AC-15/29 |
| 无限循环、超时、输出/轨迹达到上限 | Stop 能终止 Worker 并允许下一次干净运行；明确告知截断/超限 | §12/19.4、AC-16/17 |
| 代码有效但结构识别低把握 | 保留学习者源代码，提供相关 Hint/人工修改路径，不断言“错误” | §10.3、AC-14 |
| 功能通过但没有练到指定概念 | 分别显示功能通过与概念未通过，尝试不得完成 | §12.8/15、AC-18/19 |
| 使用已揭示代码或撤销 Next Step | 保留帮助史，不据源码恢复而授予 Independent | §15、[决策 0001](../decisions/0001-v01-implementation-policy.md)、AC-19/20 |
| 浏览器存储失败、冲突、刷新或删除 | 明示“本机/待保存/本次访问”，避免静默丢失或虚假跨设备承诺 | §14.7/16、AC-25/26、决策 0005 |
| 无法连接 Supabase（演示配置） | 核心访客学习仍可用；账号/云同步入口不做不可用承诺 | 决策 0005、演示部署检查 |

**排除：** 演示版不声明已完成托管 Supabase、跨设备恢复、账号删除、UQ 课程同步/授权、隐私法律审查、新手学习试验。当前 V0.1 也排除 XP、打卡/排行榜、通用 AI 聊天/LLM 出题评分、额外语言、教师后台、实时断点和完整移动端优化，详见规范 §4.3。没有真实能力的导航、假运行按钮或虚构用户进度不得出现在演示中。

## 4. 演示 MVP 需求与验收

状态列表示**交付验收状态**。规范/决策中的 `approved` 只表明来源获得授权；每行在本任务未经过部署和手工验收，故暂为 `unverified`。P0 必须完成该演示，P1 是演示文案和质量的配套条件，不是推迟现行规范 MUST 的许可。

| PRD ID / 优先级 / 负责人 | 目标、理由与依赖 | 可观察的验收条件；证据链接 | 当前状态 |
| --- | --- | --- | --- |
| D-01 P0 产品+UX | 访客无需注册能快速起步；依赖可用欢迎/练习入口。 | 新浏览器打开预览→至多两动作进入有意义互动；首遇新模式见结构。[AC-01/02](../../Product_Specification_v1.0.md)、[BR R-F01](../discovery/business-requirements.md)、[UX N-01/03](../discovery/ux-user-needs.md)。 | **unverified** |
| D-02 P0 教学+工程 | 提供遵循先修的标准会话；依赖经验证内容与规划器。 | 固定 seed 与多 seed 检查 10–15 项、每形式≤3、恰好一个完整工作台；内容不足时失败可见。[AC-03–05](../../Product_Specification_v1.0.md)、[BR R-F02](../discovery/business-requirements.md)。 | **unverified** |
| D-03 P0 UX+内容 | 题意、Anatomy、逻辑/伪代码、普通 Python 保持可检查连接；依赖作者映射。 | 正反映射可键盘访问；视觉区不写入源码；首遇有起步提示。[AC-07–10](../../Product_Specification_v1.0.md)、[UX N-01–03](../discovery/ux-user-needs.md)。 | **unverified** |
| D-04 P0 教学+工程 | Hint 使学习者思考，不暗改源码；依赖五类已撰写提示。 | 任一 Hint 打开前后源码完全相同，类别/强度/代码揭示情况被正确记录；缺内容不造提示。[AC-11](../../Product_Specification_v1.0.md)、[决策 0001](../decisions/0001-v01-implementation-policy.md)。 | **unverified** |
| D-05 P0 工程+教学 | Next Step 提供当前状态的一个安全语义动作；依赖解析器、步骤图与编辑器撤销。 | 一次≤1 step ID/解释；修复需明确接受；Undo 恢复原源码；不熟悉有效代码回退到相关帮助。[AC-12–14](../../Product_Specification_v1.0.md)、[BR R-F05](../discovery/business-requirements.md)。 | **unverified** |
| D-06 P0 工程 | 在浏览器内运行和回放真实 Python；依赖 Worker/Wasm/Monaco 的部署资源。 | 真实 stdout/错误、无限循环 Stop→重新 Run、真实有界轨迹、旧消息不覆盖当前结果；无服务端学生代码执行。[AC-15–17/29](../../Product_Specification_v1.0.md)、[部署检查](../demo-deployment.md)。 | **unverified** |
| D-07 P0 教学+QA | 分别报告功能与概念；帮助史与独立性不混淆；依赖内容夹具/证据规则。 | `print(a+b)` 可功能过/“存结果”概念未过；代码揭示后不称 Independent；复盘不把支持结果冒充迁移能力。[AC-18–20/24](../../Product_Specification_v1.0.md)、[决策 0001](../decisions/0001-v01-implementation-policy.md)。 | **unverified** |
| D-08 P0 工程+UX | 访客仅本机连续性，保存状态、导出和删除可信；依赖 IndexedDB。 | 保存成功后刷新恢复；失败显示限度；导出范围准确；删除后旧记录不回返。[AC-25/26](../../Product_Specification_v1.0.md)、[决策 0005](../decisions/0005-portfolio-demo-scope.md)、[合规 C-02/06](../discovery/compliance-constraints.md)。 | **unverified** |
| D-09 P0 QA+前端 | 关键路径可键盘操作、状态不靠颜色；依赖真实部署的人工检查。 | Welcome→任务→工作台→Hint/Next Step→Run/Stop→导出/删除可用键盘完成，结果播报/焦点可理解。[AC-27](../../Product_Specification_v1.0.md)、[合规 C-12](../discovery/compliance-constraints.md)。 | **unverified** |
| D-10 P0 工程+QA | 私有仓库 Vercel 预览可分享，且资源在部署版实际加载；依赖项目/权限。 | 记录 URL、commit、浏览器，运行生产预览烟测验证 Monaco、Tree-sitter Wasm、Pyodide Worker、Run/Stop/trace；检查页面无破损/误导。[决策 0005](../decisions/0005-portfolio-demo-scope.md)、[部署检查](../demo-deployment.md)。 | **unverified** |
| D-11 P0 产品+内容+隐私 | 演示说明本机数据范围和非 UQ 官方身份，不作未经验证的学习/同步承诺；依赖实际页面和服务商流。 | 页面文案与网络/本机行为一致；UQ logo/官方认可声明无授权则不用；记录审查截图。[合规 C-02/10](../discovery/compliance-constraints.md)、[决策 0005](../decisions/0005-portfolio-demo-scope.md)。 | **unverified** |
| D-12 P1 产品+数据 | 演示与未来产品指标分开，不能用测试通过数代替用户转化/学习成效；依赖指标字典。 | 演示报告只列可复现任务成功/失败与样本范围；无“UQ 学生采用率”数字。[数据 M-01–10](../discovery/data-baseline.md)、[UX 阶段关口](../discovery/ux-user-needs.md)。 | **unverified** |

### 4.1 非功能与集成边界

- **响应与可靠性：** 有加载/运行/停止/失败状态；有源码/运行时长/输出/轨迹上限。规范 §19.4/20.2 给出工程边界及待测的响应目标；现有本地烟测范围不能替代部署性能。[数据报告 M-09/10](../discovery/data-baseline.md)。
- **数据与安全：** 演示中 Supabase 环境变量不配置，学习者代码只在自己的浏览器 Worker 执行；本机记录不宣称跨设备保存，运维日志不泄露源码/密钥。[决策 0005](../decisions/0005-portfolio-demo-scope.md)、[规范 §16/19](../../Product_Specification_v1.0.md)。
- **内容质量：** 使用已版本化、经校验的变量/算术和循环内容；不在 PRD 中改教学目标或“独立”规则。[规范 §4/13](../../Product_Specification_v1.0.md)、[内容库存](../v0.1-content-inventory.md)。
- **外部依赖：** Vercel/GitHub 私有仓库接入待确认；公开 V0.1 的 Supabase 托管与隐私法律审查是后续依赖，不能通过演示版绕过。[合规清单](../discovery/compliance-constraints.md)。

## 5. 需求追踪矩阵

此矩阵把发现材料的**假设/基线缺口**与已批准行为、演示需求和验证证据接起来。N-xx 不代表已观察到学生行为；M-xx 目前无真实线上数值。测试文件仅提供复测入口，不自动赋予 passed。

| 发现/业务/合规源 | 演示 PRD ID | 规范/决策及 AC | QA 证据入口与需要补的证据 |
| --- | --- | --- | --- |
| [UX N-01/03](../discovery/ux-user-needs.md)、[BR R-F01](../discovery/business-requirements.md) | D-01 | 规范 §3/5，AC-01/02 | [会话 E2E](../../tests/e2e/session.spec.ts)；补真实首次访问/新手观察。 |
| [UX N-02/03](../discovery/ux-user-needs.md)、[BR R-F02](../discovery/business-requirements.md) | D-02 | §7、决策 0001，AC-03–05 | [会话单测](../../tests/unit/session.test.ts)与 E2E；补部署内容池/路径。 |
| [UX N-01/02](../discovery/ux-user-needs.md)、[BR R-F03](../discovery/business-requirements.md) | D-03 | §8，AC-07–10 | [内容/映射测试](../../tests/unit/content.test.ts)、[学习者 UX E2E](../../tests/e2e/learner-ux.spec.ts)；补键盘观察。 |
| [UX N-05](../discovery/ux-user-needs.md)、[BR R-F04/05](../discovery/business-requirements.md) | D-04/05 | §9/10、决策 0001，AC-11–14 | [下一步单测](../../tests/unit/next-action.test.ts)、[学习者下一步 E2E](../../tests/e2e/learner-next-step.spec.ts)；补 Hint 源码不变和修复同意检查。 |
| [UX N-04](../discovery/ux-user-needs.md)、[BR R-F06](../discovery/business-requirements.md)、[数据 M-09/10](../discovery/data-baseline.md) | D-06/10 | §12/19，AC-15–17/29 | [多浏览器烟测](../../tests/smoke/release.spec.ts)；补实际 Vercel URL/性能/Worker 资产证据。 |
| [UX N-06](../discovery/ux-user-needs.md)、[BR R-F07/08](../discovery/business-requirements.md) | D-07 | §15/23，AC-18–20/24 | [评估单测](../../tests/unit/assessment.test.ts)、[分类单测](../../tests/unit/attempt-classification.test.ts)；补真实新手解释/迁移研究。 |
| [UX N-07](../discovery/ux-user-needs.md)、[BR R-F09](../discovery/business-requirements.md)、[合规 C-02/06](../discovery/compliance-constraints.md) | D-08/11 | §14/16、决策 0005，AC-25/26 | [本地连续性 E2E](../../tests/e2e/local-lifecycle.spec.ts)；补部署抓包/删除后重载。 |
| [UX N-08](../discovery/ux-user-needs.md)、[BR R-N01](../discovery/business-requirements.md)、[合规 C-12](../discovery/compliance-constraints.md) | D-09 | §20.3，AC-27 | [练习可理解性 E2E](../../tests/e2e/practice-clarity.spec.ts)；补人工键盘/辅助技术记录。 |
| [数据 M-01–08](../discovery/data-baseline.md)、[合规 C-13](../discovery/compliance-constraints.md) | D-12 | §16.5、决策 0005 | 现无线上访客导出；另做合法合规的研究样本/指标复算，不能给出率值。 |

## 6. 三维质量、目标与当前差距

| 维度 | 目标与验收 | 当前观察/估计 | 差距、风险和下一验证 |
| --- | --- | --- | --- |
| 商业价值 | 可分享给招聘方的真实交互演示，产品负责人确认演示成功标准；UQ 采用/付费目标另决定 | 私有仓库和演示方向已批准；Vercel 项目/链接未确认，商业 KPI 未定义 | 不能算招聘转化或市场采用；确认展示对象、链接、版本及评审反馈，记录而不伪造比例。 |
| 用户体验 | 新人至多两动作进入有意义任务；能找到首步、帮助、运行和本机数据操作，理解反馈 | 规范提供 AC；[UX 报告](../discovery/ux-user-needs.md)无参与者数据 | 工程路径可运行不证明新手理解；用 T-01–07 做无引导观察与反例记录。 |
| 技术质量 | 部署后真实 Run/Stop/Trace、数据恢复/删除、键盘关键路径及资源加载通过 | [发布状态](../release-readiness.md)仅列本地检查，实际部署待定 | 本地 smoke 不证明公开预览网络；按 D-06/08/09/10 在同一 commit/URL 重测。 |

不能压成总分：招聘方能打开页面不等于新手能学会；自动化测试通过不等于隐私声明准确；用户喜欢新视觉也不能抵消代码揭示后错误授予 Independent。

## 7. 路线图、依赖与变更控制

| 阶段 | 可交付范围与退出条件 | 依赖/授权状态 |
| --- | --- | --- |
| 0. 界面研究/原型（可与演示核验并行） | 用[界面蓝图](../../README_PRODUCT_BLUEPRINT.md)做清楚标注模拟的原型并观察新手；只提设计改动建议，不改学习规则。 | UX 研究招募/同意尚未安排；具体重设计未获规范批准。 |
| 1. 访客演示 MVP（本 PRD） | D-01–11 经同一部署版本验收；D-12 的对外声明不伪造指标；私有仓库 Vercel 链接可分享。 | 决策 0005 已批准目标；Vercel 项目/权限与本 PRD 签收、部署测试仍缺。 |
| 2. 公开 V0.1（独立发布决定） | 规范 AC-01–29/§25、托管所有权/隐私/可访问性、AC-30 研究计划或记录全部按发布关口签收。 | [发布清单](../release-readiness.md)仍开放；不因阶段 1 通过而自动进入。 |
| 3. 证据驱动的扩展 | 若研究支持，再讨论 UQ 跨专业情境、新课程或更大重设计；课程同步/LLM 等另立产品研究与决策。 | 不属于本 MVP，不能预先作为导航占位。 |

**变更控制：** 每项变更写明来源/用户任务、影响的 PRD ID 和规范 AC、内容/代码/数据/隐私影响、验收夹具及回退；产品负责人确认是否为现有规范内设计选择。改变学习者可见行为、帮助证据、完成判定或 V0.1 排除项时，先更新根规范或写明确批准决策；UI 原型发现不能自行覆盖已批准规则。P0 缺项不得以漂亮的演示截屏“条件性放行”。

## 8. 证据与假设登记簿

| ID | 来源、版本/日期、方法/样本 | 可用结论及置信度 | 限制/缺失证据 |
| --- | --- | --- | --- |
| E-01 | [规范](../../Product_Specification_v1.0.md) v1.0，2026-10-04；[决策 0001](../decisions/0001-v01-implementation-policy.md)、[0005](../decisions/0005-portfolio-demo-scope.md) 2026-10-04/12-04 | 高：产品行为与演示授权边界 | 不是当前部署或学生访谈。 |
| E-02 | [UX 报告](../discovery/ux-user-needs.md) v0.1，2026-12-04；桌面研究/访谈计划，参与者 0 | 高：需要研究哪些任务；低：任何真实学生痛点的频率 | 招募、原话、反例、难度分组均缺。 |
| E-03 | [数据报告](../discovery/data-baseline.md) v0.1，2026-12-04；源码/文档盘点，无线上导出 | 高：指标定义和追踪缺口；无真实转化置信度 | 访问分母、时间窗、设备/来源分群及批准阈值缺。 |
| E-04 | [业务需求](../discovery/business-requirements.md) v0.1，2026-12-04；规范映射 | 高：规范内 R/BR 可追溯 | R-P01 的 UQ 扩张仍是提案，不是授权。 |
| E-05 | [合规清单](../discovery/compliance-constraints.md) v0.1，2026-12-04；仓库/官方资料盘点 | 高：待核查的数据类别；法律适用性未验证 | 运营主体、托管项目、地区、联系渠道和专业审查缺。 |
| E-06 | [发布状态](../release-readiness.md)、[部署检查](../demo-deployment.md)，2026-12-04；本地自动化记录/待办 | 中：本地实现和测试路径存在 | PRD 未重跑，真实部署/人工键盘/新手数据均缺。 |
| A-01 | 本 PRD 工作假设，2026-12-04 | 招聘方是演示评审者，学习者仍是产品设计对象；未验证 | 产品负责人确认评审场景与对外文案。 |

## 9. 验收阻碍、决策备选与交接

| 关口 ID | 通过条件 | 状态 | 修复负责人/截止 | 复测方式 |
| --- | --- | --- | --- | --- |
| G-P01 | 产品负责人签收本 PRD 的 D-01–12、排除项、依赖与变更控制 | **unverified** | 产品负责人；部署实施前，日期待定 | 记录批准版本/日期/任何修改后的规范或决策 ID。 |
| G-P02 | D-01–11 在同一 Vercel 预览 URL/commit 的适用场景通过且有记录 | **unverified** | 工程+QA；演示对外分享前，日期待定 | [部署检查](../demo-deployment.md)、自动 smoke 和人工关键路径。 |
| G-P03 | D-11 的数据/UQ/功能文案与实际部署一致，关键键盘路径可用 | **unverified** | 产品+内容+UX/QA；演示分享前，日期待定 | 页面截图、抓包/本地行为及键盘复核。 |
| G-P04 | 公开 V0.1 的隐私/托管/试用/可访问性/AC 证据另行签收 | **unverified** | 产品+安全+UX+QA；公开 V0.1 决策前，日期待定 | [发布状态](../release-readiness.md)与规范 §25 逐条核对。 |
| G-P05 | 核心 UQ 需求和市场目标有用户/业务来源及可测试条件 | **unverified** | 产品+UX+数据；扩大人群或课程范围前，日期待定 | UQ 目标学生观察、业务目标/基线文件、反例与分组。 |

`passed` 需可复查的同版本证据；`conditional` 必须列已接受的剩余风险、接受负责人和确定复测日期；`failed` 需有反证；`unverified` 表示证据不足。此 PRD 尚无条件性放行。

**范围冲突及备选：** 方案 A 沿用已批准访客演示，保持 UQ 仅为潜在招募/题目情境；收益是最短路径展示真实学习闭环，成本是部署与有限评审，风险是不能证明 UQ 市场适配。方案 B 先扩成 UQ 课程专用 MVP；收益是可能更贴近课程，成本是跨专业研究、教材/验收/品牌/隐私审核及规范变更，风险是拖延演示且无校方关系依据。金额和排期未提供，不编造。**决策人：产品负责人。** 当前批准文件支持 A；B 需要研究与新批准，不自动进入本 PRD。

**交给设计：** 依据 D-01/03/04/05/07/08/09/11 与 UX T-01–07 设计页面状态、错误/帮助/保存文案和键盘路径；提供原型标注、空/失败/加载状态，逐项确认不改变学习证据。需要 UQ 招募结果和已批准的界面变更决定。

**交给工程：** 按 D-02/05/06/08/10 完成可复现的部署核验；保留纯策略、Worker、本地数据边界和零 LLM。需要 Vercel 项目权限、私有仓库可导入状态、目标 URL/commit；演示中 Supabase 变量不配置。

**交给 QA：** 以追踪矩阵复用现有夹具，再在实际预览复测所有 P0；记录环境/版本/截图/失败与例外，不能仅凭旧本地结果标 passed。需要部署链接、目标浏览器与可访问性检查工具。

**下轮必须重测：** 任何新增设计与首遇结构/Hint/Next Step 的相容性；预览 Worker/Wasm/Monaco 的冷加载；Stop 后恢复；本机删除/导出；UQ 文案/品牌；真实新手的题意→代码理解与异境迁移。新基线或课程合作资料到来后，更新本 PRD 版本和冲突记录。
