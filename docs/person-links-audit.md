# 人物 ↔ 作品/实物链接派生 · 只读比对报告

> 本文件由只读命令生成，数据来自 `compileKnowledge()` 对当时 `knowledge/` 的解析，不写入任何作者源稿。
> 复现时从合并报告的提交（PR #143，`453449b`）建立临时工作树，再运行 `npm.cmd run knowledge:migrate -- --person-links`（Windows PowerShell）。该修订保留人物原填字段，当前主分支已统一派生。

## 口径

比较两套集合：作者在人物 frontmatter 里写的 `works:` / `objects:` 与按下列规则推导的集合。

```text
works(P)   = { w | w.attribution[].person == P }
           ∪ { w | ∃ o ∈ objects(w): o.attribution?.person == P }
           ∪ { w | w 的导读 guidePeople 含 P }
objects(P) = { o | o.attribution?.person == P }
           ∪ { o | o.workId ∈ works(P) }
notes(P)   = 作者写在笔记 people 字段里的人（不派生，仅列出）
```

推导结果按语料文件顺序（稳定 ID 排序）输出；这与读者现在看到的 `dataset.works` / `dataset.objects` 顺序一致，不额外排序。

## 总览

- 人物记录：59 位。
- 差异合计：**115** 处（作品：推导有 17、作者多写 0；实物：推导有 98、作者多写 0）。
- 作者写了但推导集合没有的条目共 0 条；删掉 `works:` / `objects:` 后不会有任何作者链接失去依据。
- 附录 B.5 的旧口径（只看作品/实物 attribution，不含实物级回指与 guidePeople）在本语料上重算为 **38** 处：作品 12（作者多写 3、反向 9），实物 26（作者多写 25、反向 1）。
- 这 38 条旧口径差异中，作者多写的 28 条全部被更宽的规则吸收；反向的 10 条全部进入推导集合。作者集合没有一条落在推导集合之外。

## 59 位人物总表

| 人物（ID） | works 作者 | works 推导 | 差 | objects 作者 | objects 推导 | 差 | 笔记 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 蔡襄（`cai-xiang`） | 1 | 1 | 0 | 0 | 1 | **1** | 1 |
| 蔡邕（`cai-yong`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 邓石如（`deng-shiru`） | 3 | 3 | 0 | 1 | 3 | **2** | 0 |
| 邓文原（`deng-wenyuan`） | 1 | 1 | 0 | 1 | 1 | 0 | 0 |
| 董其昌（`dong-qichang`） | 0 | 3 | **3** | 0 | 3 | **3** | 1 |
| 冯承素（`feng-chengsu`） | 1 | 1 | 0 | 1 | 2 | **1** | 0 |
| 傅山（`fu-shan`） | 1 | 1 | 0 | 1 | 1 | 0 | 0 |
| 怀素（`huai-su`） | 2 | 2 | 0 | 2 | 2 | 0 | 0 |
| 黄庭坚（`huang-tingjian`） | 2 | 3 | **1** | 0 | 3 | **3** | 1 |
| 皇象（`huang-xiang`） | 1 | 1 | 0 | 2 | 2 | 0 | 0 |
| 李建中（`li-jianzhong`） | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 李世民（`li-shimin`） | 2 | 2 | 0 | 0 | 3 | **3** | 0 |
| 李斯（`li-si`） | 3 | 3 | 0 | 0 | 3 | **3** | 1 |
| 李阳冰（`li-yangbing`） | 2 | 2 | 0 | 0 | 2 | **2** | 0 |
| 李邕（`li-yong`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 林逋（`lin-bu`） | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 林则徐（`lin-zexu`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 柳公权（`liu-gongquan`） | 6 | 6 | 0 | 0 | 7 | **7** | 2 |
| 陆机（`lu-ji`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 陆游（`lu-you`） | 0 | 1 | **1** | 0 | 1 | **1** | 0 |
| 米芾（`mi-fu`） | 3 | 3 | 0 | 0 | 3 | **3** | 1 |
| 欧阳通（`ouyang-tong`） | 1 | 1 | 0 | 0 | 1 | **1** | 1 |
| 欧阳修（`ouyang-xiu`） | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 欧阳询（`ouyang-xun`） | 5 | 6 | **1** | 0 | 7 | **7** | 1 |
| 沈尹默（`shen-yinmo`） | 1 | 1 | 0 | 0 | 0 | 0 | 1 |
| 宋克（`song-ke`） | 1 | 1 | 0 | 1 | 1 | 0 | 0 |
| 苏轼（`su-shi`） | 2 | 2 | 0 | 0 | 2 | **2** | 1 |
| 孙过庭（`sun-guoting`） | 1 | 1 | 0 | 1 | 1 | 0 | 0 |
| 索靖（`suo-jing`） | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 王宠（`wang-chong`） | 2 | 2 | 0 | 0 | 2 | **2** | 1 |
| 王铎（`wang-duo`） | 5 | 6 | **1** | 0 | 6 | **6** | 1 |
| 王僧虔（`wang-sengqian`） | 0 | 1 | **1** | 0 | 1 | **1** | 0 |
| 王献之（`wang-xianzhi`） | 5 | 6 | **1** | 5 | 6 | **1** | 1 |
| 王羲之（`wang-xizhi`） | 12 | 14 | **2** | 14 | 16 | **2** | 2 |
| 王珣（`wang-xun`） | 1 | 1 | 0 | 0 | 1 | **1** | 1 |
| 王远（`wang-yuan`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 卫夫人（`wei-furen`） | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 文徵明（`wen-zhengming`） | 0 | 1 | **1** | 0 | 1 | **1** | 0 |
| 翁方纲（`weng-fanggang`） | 1 | 1 | 0 | 1 | 2 | **1** | 0 |
| 吴昌硕（`wu-changshuo`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 鲜于枢（`xianyu-shu`） | 2 | 2 | 0 | 2 | 2 | 0 | 0 |
| 颜真卿（`yan-zhenqing`） | 8 | 8 | 0 | 0 | 9 | **9** | 2 |
| 杨凝式（`yang-ningshi`） | 2 | 2 | 0 | 1 | 2 | **1** | 0 |
| 杨维桢（`yang-weizhen`） | 2 | 2 | 0 | 0 | 2 | **2** | 1 |
| 伊秉绶（`yi-bingshou`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 于右任（`yu-youren`） | 1 | 1 | 0 | 1 | 1 | 0 | 0 |
| 虞世南（`yushi-nan`） | 2 | 2 | 0 | 0 | 2 | **2** | 0 |
| 张即之（`zhang-jizhi`） | 1 | 1 | 0 | 0 | 1 | **1** | 1 |
| 张旭（`zhang-xu`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 赵佶（`zhao-ji`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 赵孟頫（`zhao-mengfu`） | 6 | 8 | **2** | 2 | 9 | **7** | 1 |
| 赵朴初（`zhao-puchu`） | 1 | 1 | 0 | 0 | 1 | **1** | 1 |
| 赵之谦（`zhao-zhiqian`） | 1 | 1 | 0 | 0 | 1 | **1** | 0 |
| 郑道昭（`zheng-daozhao`） | 1 | 1 | 0 | 0 | 2 | **2** | 0 |
| 智永（`zhi-yong`） | 1 | 1 | 0 | 0 | 3 | **3** | 0 |
| 钟繇（`zhong-yao`） | 3 | 3 | 0 | 0 | 1 | **1** | 1 |
| 褚遂良（`zhu-suiliang`） | 2 | 3 | **1** | 0 | 3 | **3** | 1 |
| 朱熹（`zhu-xi`） | 0 | 1 | **1** | 0 | 1 | **1** | 0 |
| 祝允明（`zhu-yunming`） | 1 | 2 | **1** | 1 | 2 | **1** | 0 |

## 逐人明细

只列出有差异或有相关笔记的人物；其余人物两套集合相等。

### 蔡襄 / Cai Xiang (`cai-xiang`) — 1 处差异

- 作者写：works `cai-zishu`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `dpm-cai-zishu-026` — 依据：works[cai-zishu ← work.attribution[author-and-calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-06-song`

### 蔡邕 / Cai Yong (`cai-yong`) — 1 处差异

- 作者写：works `xiping-stone-classics`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `fragment-xiping-national-museum` — 依据：works[xiping-stone-classics ← work.attribution[calligrapher]]

### 邓石如 / Deng Shiru (`deng-shiru`) — 2 处差异

- 作者写：works `deng-kaishu`、`deng-xinzhou-shi`、`deng-shiru-baishicaotangji`；objects `deng-baishicaotangji-six-panels`
- 推导出：works 3 项；objects 3 项
- 实物 · 推导有、作者未写（2）：
  - `scroll-deng-xinzhou` — 依据：works[deng-xinzhou-shi ← work.attribution[author-and-calligrapher]]
  - `witness-deng-kaishu` — 依据：works[deng-kaishu ← work.attribution[calligrapher]]

### 董其昌 / Dong Qichang (`dong-qichang`) — 6 处差异

- 作者写：works （空）；objects （空）
- 推导出：works 3 项；objects 3 项
- 作品 · 推导有、作者未写（3）：
  - `dong-lunshu` — 依据：work.attribution[calligrapher]
  - `hanshi` — 依据：guide.people
  - `lingfei-jing` — 依据：guide.people
- 实物 · 推导有、作者未写（3）：
  - `album-lingfei-jing` — 依据：works[lingfei-jing ← guide.people]
  - `witness-dong-lunshu` — 依据：works[dong-lunshu ← work.attribution[calligrapher]]
  - `witness-hanshi` — 依据：works[hanshi ← guide.people]
- 相关笔记（保持作者填写，不派生）：`lingfei-column-reading`

### 冯承素 / Feng Chengsu (`feng-chengsu`) — 1 处差异

- 作者写：works `lanting`；objects `witness-lanting`
- 推导出：works 1 项；objects 2 项
- 实物 · 推导有、作者未写（1）：
  - `dingwu-zhan` — 依据：works[lanting ← object.attribution[witness-lanting:copyist]; guide.people]

### 黄庭坚 / Huang Tingjian (`huang-tingjian`) — 4 处差异

- 作者写：works `songfeng`、`zhushangzuo-tie`；objects （空）
- 推导出：works 3 项；objects 3 项
- 作品 · 推导有、作者未写（1）：
  - `hanshi` — 依据：guide.people
- 实物 · 推导有、作者未写（3）：
  - `witness-hanshi` — 依据：works[hanshi ← guide.people]
  - `witness-songfeng` — 依据：works[songfeng ← work.attribution[calligrapher]]
  - `zhushangzuo-tie-scroll` — 依据：works[zhushangzuo-tie ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-06-song`

### 李世民 / Li Shimin (`li-shimin`) — 3 处差异

- 作者写：works `jinci-zhi-ming`、`wen-quan-ming`；objects （空）
- 推导出：works 2 项；objects 3 项
- 实物 · 推导有、作者未写（3）：
  - `rubbing-wenquan-ming` — 依据：works[wen-quan-ming ← work.attribution[author-and-calligrapher]]
  - `stele-jinci-ming-1772` — 依据：works[jinci-zhi-ming ← work.attribution[author-and-calligrapher]]
  - `stele-jinci-ming` — 依据：works[jinci-zhi-ming ← work.attribution[author-and-calligrapher]]

### 李斯 / Li Si (`li-si`) — 3 处差异

- 作者写：works `langya-keshi`、`taishan-keshi`、`yishan-inscription`；objects （空）
- 推导出：works 3 项；objects 3 项
- 实物 · 推导有、作者未写（3）：
  - `fragment-langya-keshi` — 依据：works[langya-keshi ← work.attribution[calligrapher]]
  - `stele-taishan-keshi` — 依据：works[taishan-keshi ← work.attribution[calligrapher]]
  - `stele-yishan-inscription` — 依据：works[yishan-inscription ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-02-qin-han`

### 李阳冰 / Li Yangbing (`li-yangbing`) — 2 处差异

- 作者写：works `sanfen-ji`、`yan-jiamiao-bei`；objects （空）
- 推导出：works 2 项；objects 2 项
- 实物 · 推导有、作者未写（2）：
  - `stele-sanfen-ji` — 依据：works[sanfen-ji ← work.attribution[calligrapher]]
  - `stele-yan-jiamiao` — 依据：works[yan-jiamiao-bei ← work.attribution[title-writer]]

### 李邕 / Li Yong (`li-yong`) — 1 处差异

- 作者写：works `lushan-si-bei`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `stele-lushan-si` — 依据：works[lushan-si-bei ← work.attribution[author-and-calligrapher]]

### 林则徐 / Lin Zexu (`lin-zexu`) — 1 处差异

- 作者写：works `lin-zexu-huashan`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `stele-lin-zexu-huashan` — 依据：works[lin-zexu-huashan ← work.attribution[author-and-calligrapher]]

### 柳公权 / Liu Gongquan (`liu-gongquan`) — 7 处差异

- 作者写：works `xuanmi-ta-bei`、`shen-ce-jun-bei`、`huiyuan-guan-zhonglou-ming`、`mengzhao`、`guifeng`、`liugongquan-jingangjing`；objects （空）
- 推导出：works 6 项；objects 7 项
- 实物 · 推导有、作者未写（7）：
  - `dpm-guifeng-026` — 依据：works[guifeng ← work.attribution[title-writer]]
  - `dpm-mengzhao-026` — 依据：works[mengzhao ← work.attribution[calligrapher]]
  - `dpm-xuanmi-ta-bei-026` — 依据：works[xuanmi-ta-bei ← work.attribution[calligrapher]]
  - `liu-jingangjing-scroll` — 依据：works[liugongquan-jingangjing ← work.attribution[calligrapher]]
  - `rubbing-shence-jun` — 依据：works[shen-ce-jun-bei ← work.attribution[calligrapher]; guide.people]
  - `stele-huiyuan-zhonglou` — 依据：works[huiyuan-guan-zhonglou-ming ← work.attribution[calligrapher]]
  - `stele-xuanmi-ta` — 依据：works[xuanmi-ta-bei ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-05-sui-tang`、`shence-rubbing-reading`

### 陆机 / Lu Ji (`lu-ji`) — 1 处差异

- 作者写：works `pingfu-tie`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `pingfu-tie-scroll` — 依据：works[pingfu-tie ← work.attribution[author-and-calligrapher]]

### 陆游 / Lu You (`lu-you`) — 2 处差异

- 作者写：works （空）；objects （空）
- 推导出：works 1 项；objects 1 项
- 作品 · 推导有、作者未写（1）：
  - `lu-you-zishu-shi` — 依据：work.attribution[calligrapher]
- 实物 · 推导有、作者未写（1）：
  - `scroll-lu-you-shi` — 依据：works[lu-you-zishu-shi ← work.attribution[calligrapher]]

### 米芾 / Mi Fu (`mi-fu`) — 3 处差异

- 作者写：works `tiaoxi`、`shusu`、`shanhu`；objects （空）
- 推导出：works 3 项；objects 3 项
- 实物 · 推导有、作者未写（3）：
  - `dpm-shanhu-026` — 依据：works[shanhu ← work.attribution[calligrapher]]
  - `witness-shusu` — 依据：works[shusu ← work.attribution[calligrapher]]
  - `witness-tiaoxi` — 依据：works[tiaoxi ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-06-song`

### 欧阳通 / Ouyang Tong (`ouyang-tong`) — 1 处差异

- 作者写：works `daoyin-fashi-bei`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `stele-daoyin-fashi` — 依据：works[daoyin-fashi-bei ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-05-sui-tang`

### 欧阳询 / Ouyang Xun (`ouyang-xun`) — 8 处差异

- 作者写：works `jiuchenggong-liquan-ming`、`huangfu-dan-bei`、`huadu-si`、`yugong-gong-bei`、`zhanghan`；objects （空）
- 推导出：works 6 项；objects 7 项
- 作品 · 推导有、作者未写（1）：
  - `bushang-tie` — 依据：work.attribution[calligrapher]
- 实物 · 推导有、作者未写（7）：
  - `bushang-tie-leaf` — 依据：works[bushang-tie ← work.attribution[calligrapher]]
  - `dpm-zhanghan-026` — 依据：works[zhanghan ← work.attribution[calligrapher]]
  - `huadu-siou` — 依据：works[huadu-si ← work.attribution[calligrapher]]
  - `rubbing-yugong-nansong` — 依据：works[yugong-gong-bei ← work.attribution[calligrapher]]
  - `stele-huangfu-dan` — 依据：works[huangfu-dan-bei ← work.attribution[calligrapher]]
  - `stele-jiuchenggong` — 依据：works[jiuchenggong-liquan-ming ← work.attribution[calligrapher]; guide.people]
  - `stele-yugong` — 依据：works[yugong-gong-bei ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-05-sui-tang`

### 沈尹默 / Shen Yinmo (`shen-yinmo`) — 无差异

- 作者写：works `shen-yinmo-dakai-jia`；objects （空）
- 推导出：works 1 项；objects 0 项
- 相关笔记（保持作者填写，不派生）：`essay-08-qing-modern`

### 苏轼 / Su Shi (`su-shi`) — 2 处差异

- 作者写：works `hanshi`、`zhiping-tie`；objects （空）
- 推导出：works 2 项；objects 2 项
- 实物 · 推导有、作者未写（2）：
  - `witness-hanshi` — 依据：works[hanshi ← work.attribution[calligrapher]; guide.people]
  - `zhiping-tie-scroll` — 依据：works[zhiping-tie ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-06-song`

### 王宠 / Wang Chong (`wang-chong`) — 2 处差异

- 作者写：works `you-baoshan-ji`、`song-chen-ziling`；objects （空）
- 推导出：works 2 项；objects 2 项
- 实物 · 推导有、作者未写（2）：
  - `baoshan-scroll` — 依据：works[you-baoshan-ji ← work.attribution[author-and-calligrapher]]
  - `song-chen-ziling-leaf` — 依据：works[song-chen-ziling ← work.attribution[author-and-calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-07-yuan-ming`

### 王铎 / Wang Duo (`wang-duo`) — 7 处差异

- 作者写：works `wangduo-songyou-shi`、`wangduo-zishu-shi`、`wangduo-zhangbaoyi`、`wangduo-dufu-shi`、`wangduo-linru-tie`；objects （空）
- 推导出：works 6 项；objects 6 项
- 作品 · 推导有、作者未写（1）：
  - `zhao-luoshen` — 依据：guide.people
- 实物 · 推导有、作者未写（6）：
  - `scroll-wangduo-dufu` — 依据：works[wangduo-dufu-shi ← work.attribution[calligrapher]]
  - `scroll-wangduo-linru` — 依据：works[wangduo-linru-tie ← work.attribution[calligrapher]]
  - `scroll-wangduo-shi` — 依据：works[wangduo-zishu-shi ← work.attribution[calligrapher]]
  - `scroll-wangduo-songyou` — 依据：works[wangduo-songyou-shi ← work.attribution[calligrapher]]
  - `scroll-wangduo-zhangbaoyi` — 依据：works[wangduo-zhangbaoyi ← work.attribution[calligrapher]]
  - `witness-zhao-luoshen` — 依据：works[zhao-luoshen ← guide.people]
- 相关笔记（保持作者填写，不派生）：`essay-07-yuan-ming`

### 王僧虔 / Wang Sengqian (`wang-sengqian`) — 2 处差异

- 作者写：works （空）；objects （空）
- 推导出：works 1 项；objects 1 项
- 作品 · 推导有、作者未写（1）：
  - `wansui-tongtian-tie` — 依据：work.attribution[calligrapher]
- 实物 · 推导有、作者未写（1）：
  - `wansui-tongtian-scroll` — 依据：works[wansui-tongtian-tie ← work.attribution[calligrapher]]

### 王献之 / Wang Xianzhi (`wang-xianzhi`) — 2 处差异

- 作者写：works `luoshen-shisanhang`、`zhongqiu`、`wansui-tongtian-tie`、`yatouwan`、`dongshansong`；objects `luoshen-yuban-stone`、`dpm-zhongqiu-026`、`wansui-tongtian-scroll`、`yatouwan-scroll`、`dongshansong-leaf`
- 推导出：works 6 项；objects 6 项
- 作品 · 推导有、作者未写（1）：
  - `zhao-luoshen` — 依据：guide.people
- 实物 · 推导有、作者未写（1）：
  - `witness-zhao-luoshen` — 依据：works[zhao-luoshen ← guide.people]
- 相关笔记（保持作者填写，不派生）：`essay-03-wei-jin`

### 王羲之 / Wang Xizhi (`wang-xizhi`) — 4 处差异

- 作者写：works `lanting`、`kuaixue`、`shiqi-tie`、`wansui-tongtian-tie`、`yuanhuan`、`pingan-hero-fengju`、`xingrang`、`shangyu`、`hanqie`、`leyilun`、`huangting`、`xuanshi-biao`；objects `witness-lanting`、`dingwu-zhan`、`witness-kuaixue`、`shiqi-tie-album`、`wansui-tongtian-scroll`、`yuanhuan-scroll`、`pingan-hero-fengju-scroll`、`xingrang-scroll`、`npm-xingrang-scroll`、`shangyu-scroll`、`hanqie-scroll`、`leyilun-rubbing`、`huangting-rubbing`、`rubbing-xuanshi-biao`
- 推导出：works 14 项；objects 16 项
- 作品 · 推导有、作者未写（2）：
  - `ji-wang-shengjiao-xu` — 依据：guide.people
  - `zhao-luoshen` — 依据：guide.people
- 实物 · 推导有、作者未写（2）：
  - `stele-ji-wang-shengjiao-xu` — 依据：works[ji-wang-shengjiao-xu ← guide.people]
  - `witness-zhao-luoshen` — 依据：works[zhao-luoshen ← guide.people]
- 相关笔记（保持作者填写，不派生）：`essay-03-wei-jin`、`jiwang-opening-columns`

### 王珣 / Wang Xun (`wang-xun`) — 1 处差异

- 作者写：works `boyuan`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `witness-boyuan` — 依据：works[boyuan ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-03-wei-jin`

### 王远 / Wang Yuan (`wang-yuan`) — 1 处差异

- 作者写：works `shimen-ming`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `cliff-shimen-ming` — 依据：works[shimen-ming ← work.attribution[calligrapher]]

### 文徵明 / Wen Zhengming (`wen-zhengming`) — 2 处差异

- 作者写：works （空）；objects （空）
- 推导出：works 1 项；objects 1 项
- 作品 · 推导有、作者未写（1）：
  - `wen-guiqulai` — 依据：work.attribution[calligrapher]
- 实物 · 推导有、作者未写（1）：
  - `witness-wen-guiqulai` — 依据：works[wen-guiqulai ← work.attribution[calligrapher]]

### 翁方纲 / Weng Fanggang (`weng-fanggang`) — 1 处差异

- 作者写：works `liqi-bei`；objects `stele-liqi`
- 推导出：works 1 项；objects 2 项
- 实物 · 推导有、作者未写（1）：
  - `liqi-ming-44512` — 依据：works[liqi-bei ← guide.people]

### 吴昌硕 / Wu Changshuo (`wu-changshuo`) — 1 处差异

- 作者写：works `wuchangshuo-lin-shiguwen`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `scroll-wuchangshuo-shigu` — 依据：works[wuchangshuo-lin-shiguwen ← work.attribution[calligrapher]]

### 颜真卿 / Yan Zhenqing (`yan-zhenqing`) — 9 处差异

- 作者写：works `duobao-ta-bei`、`yan-qinli-bei`、`datang-zhongxing-song`、`jizhi`、`magu`、`yan-jiamiao-bei`、`dongfangshuo-huazan`、`zishu-gaoshen`；objects （空）
- 推导出：works 8 项；objects 9 项
- 实物 · 推导有、作者未写（9）：
  - `cliff-datang-zhongxing-song` — 依据：works[datang-zhongxing-song ← work.attribution[calligrapher]]
  - `dongfangshuo-stele` — 依据：works[dongfangshuo-huazan ← work.attribution[calligrapher]]
  - `dpm-rubbing-xin00045406` — 依据：works[yan-qinli-bei ← work.attribution[author-and-calligrapher]; guide.people]
  - `gaoshen-scroll` — 依据：works[zishu-gaoshen ← work.attribution[calligrapher]]
  - `stele-duobao-ta` — 依据：works[duobao-ta-bei ← work.attribution[calligrapher]; guide.people]
  - `stele-yan-jiamiao` — 依据：works[yan-jiamiao-bei ← work.attribution[author-and-calligrapher]]
  - `witness-jizhi` — 依据：works[jizhi ← work.attribution[calligrapher]; guide.people]
  - `witness-magu` — 依据：works[magu ← work.attribution[calligrapher]]
  - `yan-qinli-original-stele` — 依据：works[yan-qinli-bei ← work.attribution[author-and-calligrapher]; guide.people]
- 相关笔记（保持作者填写，不派生）：`duobao-reading`、`essay-05-sui-tang`

### 杨凝式 / Yang Ningshi (`yang-ningshi`) — 1 处差异

- 作者写：works `jiuhua-tie`、`xiare`；objects `xiare-scroll`
- 推导出：works 2 项；objects 2 项
- 实物 · 推导有、作者未写（1）：
  - `scroll-jiuhua-tie` — 依据：works[jiuhua-tie ← work.attribution[calligrapher]]

### 杨维桢 / Yang Weizhen (`yang-weizhen`) — 2 处差异

- 作者写：works `zhenjing-an-muyuan-shu`、`chengnan-changhe-shi`；objects （空）
- 推导出：works 2 项；objects 2 项
- 实物 · 推导有、作者未写（2）：
  - `chengnan-scroll` — 依据：works[chengnan-changhe-shi ← work.attribution[calligrapher]]
  - `zhenjing-an-scroll` — 依据：works[zhenjing-an-muyuan-shu ← work.attribution[author-and-calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-07-yuan-ming`

### 伊秉绶 / Yi Bingshou (`yi-bingshou`) — 1 处差异

- 作者写：works `yi-wuzi`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `witness-yi-wuzi` — 依据：works[yi-wuzi ← work.attribution[calligrapher]]

### 虞世南 / Yu Shinan (`yushi-nan`) — 2 处差异

- 作者写：works `kongzi-miaotang-bei`、`runan-gongzhu-muzhi`；objects （空）
- 推导出：works 2 项；objects 2 项
- 实物 · 推导有、作者未写（2）：
  - `runan-gongzhu-scroll` — 依据：works[runan-gongzhu-muzhi ← work.attribution[author-and-calligrapher]]
  - `stele-kongzi-miaotang` — 依据：works[kongzi-miaotang-bei ← work.attribution[author-and-calligrapher]]

### 张即之 / Zhang Jizhi (`zhang-jizhi`) — 1 处差异

- 作者写：works `shuangsong-tuge`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `scroll-shuangsong-tuge` — 依据：works[shuangsong-tuge ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-06-song`

### 张旭 / Zhang Xu (`zhang-xu`) — 1 处差异

- 作者写：works `gushi-sitie`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `scroll-gushi-sitie` — 依据：works[gushi-sitie ← work.attribution[calligrapher]]

### 赵佶 / Zhao Ji (`zhao-ji`) — 1 处差异

- 作者写：works `nongfang-shitie`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `scroll-nongfang-shitie` — 依据：works[nongfang-shitie ← work.attribution[calligrapher]]

### 赵孟頫 / Zhao Mengfu (`zhao-mengfu`) — 9 处差异

- 作者写：works `daba-bei`、`sanmen-ji`、`zhao-luoshen`、`tianguanshan-poems`、`zhao-miaoyansi`、`zhao-mengfu-daodejing`；objects `dpm-zhao-daodejing-1316`、`dpm-zhao-daodejing-forgery`
- 推导出：works 8 项；objects 9 项
- 作品 · 推导有、作者未写（2）：
  - `xiare` — 依据：object.attribution[xiare-scroll:colophon-author]
  - `zhao-jianchuan` — 依据：work.attribution[calligrapher]
- 实物 · 推导有、作者未写（7）：
  - `daba-scroll` — 依据：works[daba-bei ← work.attribution[author-and-calligrapher]]
  - `jianchuan-album` — 依据：works[zhao-jianchuan ← work.attribution[calligrapher]]
  - `miaoyansi-scroll` — 依据：works[zhao-miaoyansi ← work.attribution[calligrapher]]
  - `sanmen-scroll` — 依据：works[sanmen-ji ← work.attribution[calligrapher]]
  - `stele-tianguanshan-poems` — 依据：works[tianguanshan-poems ← work.attribution[author-and-calligrapher]]
  - `witness-zhao-luoshen` — 依据：works[zhao-luoshen ← work.attribution[calligrapher]; guide.people]
  - `xiare-scroll` — 依据：object.attribution[colophon-author]；works[xiare ← object.attribution[xiare-scroll:colophon-author]]
- 相关笔记（保持作者填写，不派生）：`essay-07-yuan-ming`

### 赵朴初 / Zhao Puchu (`zhao-puchu`) — 1 处差异

- 作者写：works `zhao-puchu-shen-colophon`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `witness-zhao-shen-colophon` — 依据：works[zhao-puchu-shen-colophon ← work.attribution[colophon-author]; guide.people]
- 相关笔记（保持作者填写，不派生）：`essay-08-qing-modern`

### 赵之谦 / Zhao Zhiqian (`zhao-zhiqian`) — 1 处差异

- 作者写：works `zhao-jijiu`；objects （空）
- 推导出：works 1 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `witness-zhao-jijiu` — 依据：works[zhao-jijiu ← work.attribution[calligrapher]]

### 郑道昭 / Zheng Daozhao (`zheng-daozhao`) — 2 处差异

- 作者写：works `zheng-wengong`；objects （空）
- 推导出：works 1 项；objects 2 项
- 实物 · 推导有、作者未写（2）：
  - `zheng-wengong-lower` — 依据：works[zheng-wengong ← work.attribution[calligrapher]; guide.people]
  - `zheng-wengong-upper` — 依据：works[zheng-wengong ← work.attribution[calligrapher]; guide.people]

### 智永 / Zhiyong (`zhi-yong`) — 3 处差异

- 作者写：works `zhiyong-zhencao-qianziwen`；objects （空）
- 推导出：works 1 项；objects 3 项
- 实物 · 推导有、作者未写（3）：
  - `dpm-rubbing-zhiyong-qianziwen` — 依据：works[zhiyong-zhencao-qianziwen ← work.attribution[calligrapher]; guide.people]
  - `ink-zhiyong-qianziwen` — 依据：works[zhiyong-zhencao-qianziwen ← work.attribution[calligrapher]; guide.people]
  - `stele-zhiyong-qianziwen` — 依据：works[zhiyong-zhencao-qianziwen ← work.attribution[calligrapher]; guide.people]

### 钟繇 / Zhong Yao (`zhong-yao`) — 1 处差异

- 作者写：works `xuanshi-biao`、`jian-jizhi-biao`、`hejie-biao`；objects （空）
- 推导出：works 3 项；objects 1 项
- 实物 · 推导有、作者未写（1）：
  - `rubbing-xuanshi-biao` — 依据：works[xuanshi-biao ← work.attribution[author]]
- 相关笔记（保持作者填写，不派生）：`essay-03-wei-jin`

### 褚遂良 / Chu Suiliang (`zhu-suiliang`) — 4 处差异

- 作者写：works `yanta`、`tongzhou-shengjiao-xu`；objects （空）
- 推导出：works 3 项；objects 3 项
- 作品 · 推导有、作者未写（1）：
  - `dazi-yinfujing` — 依据：work.attribution[calligrapher]
- 实物 · 推导有、作者未写（3）：
  - `tongzhou-stele` — 依据：works[tongzhou-shengjiao-xu ← work.attribution[calligrapher]]
  - `witness-yanta` — 依据：works[yanta ← work.attribution[calligrapher]; guide.people]
  - `yinfujing-album` — 依据：works[dazi-yinfujing ← work.attribution[calligrapher]]
- 相关笔记（保持作者填写，不派生）：`essay-05-sui-tang`

### 朱熹 / Zhu Xi (`zhu-xi`) — 2 处差异

- 作者写：works （空）；objects （空）
- 推导出：works 1 项；objects 1 项
- 作品 · 推导有、作者未写（1）：
  - `meixuexuan-buziqi` — 依据：work.attribution[author]
- 实物 · 推导有、作者未写（1）：
  - `stele-meixuexuan-buziqi` — 依据：works[meixuexuan-buziqi ← work.attribution[author]]

### 祝允明 / Zhu Yunming (`zhu-yunming`) — 2 处差异

- 作者写：works `zhu-mudan`；objects `zhu-mudan-scroll`
- 推导出：works 2 项；objects 2 项
- 作品 · 推导有、作者未写（1）：
  - `zhu-santi` — 依据：work.attribution[calligrapher]
- 实物 · 推导有、作者未写（1）：
  - `witness-zhu-santi` — 依据：works[zhu-santi ← work.attribution[calligrapher]]

## 读者可见影响（预估）

- 人物页「传世实物」栏由 `person.objects` 渲染，将新增 98 件实物。
- 「关联作品与角色」栏目前直接读作品 attribution，不读 `person.works`；以下 9 条仅由导读 guidePeople 支撑的作品在实施后应出现在该栏，需要同步改组件或确认不显示：
  - dong-qichang/hanshi、dong-qichang/lingfei-jing、huang-tingjian/hanshi、wang-duo/zhao-luoshen、wang-xianzhi/zhao-luoshen、wang-xizhi/ji-wang-shengjiao-xu、wang-xizhi/zhao-luoshen、weng-fanggang/liqi-bei、xianyu-shu/jizhi
- 读帖人物列表的排序锚点（同朝代最早作品年）将有 3 位变化：huang-tingjian（1102 → 1082）、lu-you（null → 1204）、zhu-suiliang（653 → 596）。
- 作品页「相关人物」会因反向查询变宽而新增 10 个作品页的人物链接：
  - bushang-tie + ouyang-xun；dazi-yinfujing + zhu-suiliang；dong-lunshu + dong-qichang；lu-you-zishu-shi + lu-you；meixuexuan-buziqi + zhu-xi；wansui-tongtian-tie + wang-sengqian；wen-guiqulai + wen-zhengming；xiare + zhao-mengfu；zhao-jianchuan + zhao-mengfu；zhu-santi + zhu-yunming

## 角色敏感的推导（建议重点核对）

规则对 attribution 的角色不做区分：只要 `person` 指向该人物，作品或实物就进入其集合。以下 6 条用了非创作类角色：

- 作品 `guifeng` 的 `title-writer`：`liu-gongquan`（柳公权）
- 作品 `xuanshi-biao` 的 `copyist`：`wang-xizhi`（王羲之（传））
- 作品 `yan-jiamiao-bei` 的 `title-writer`：`li-yangbing`（李阳冰）
- 作品 `zhao-puchu-shen-colophon` 的 `colophon-author`：`zhao-puchu`（赵朴初）
- 实物 `witness-lanting`（作品 `lanting`）的 `copyist`：`feng-chengsu`（冯承素（传））
- 实物 `xiare-scroll`（作品 `xiare`）的 `colophon-author`：`zhao-mengfu`（赵孟頫）

其中实物 `xiare-scroll` 的 `colophon-author`（跋尾）会把《夏热帖》整体算进赵孟頫名下；若认为跋尾不应建立作品链接，请在裁决时指明，改规则或改底层 attribution 二选一。

## 需要裁决的事项

1. 逐条确认「推导有、作者未写」的 17 条作品与 98 条实物是否接受。裁决单位为 `<人物ID>/<作品或实物ID>`；接受则实施 PR 直接按推导结果，需修正则改底层记录（作品/实物的 attribution 或导读 guidePeople），由编辑带来源完成，Agent 不改。
2. 确认「关联作品与角色」栏是否改为读取派生后的 `person.works`（当前只读 attribution；上列 9 条 guidePeople 链接目前不会出现在该栏）。这需要把 `src/components/KnowledgeLibrary.tsx` 加入实施范围。
3. 确认工作页「相关人物」的新增反向链接（10 个作品页）可以接受。
4. 确认人物列表排序锚点的 3 位变化可以接受，或在实施时另行指定顺序。
5. 笔记关联保持作者填写，不参与派生；当前有 10 篇笔记被人物页引用，共 25 条人物—笔记引用。
6. 确认角色敏感的推导（上节 6 条）是否都建立作品/实物链接。

## 与附录 B.5 的数字对照

| 口径 | 作品 | 实物 | 合计 |
| --- | ---: | ---: | ---: |
| 附录 B.5（grep 计数，未经编译） | 12 | 25 | 37 |
| 本报告旧口径重算（仅 attribution） | 12 | 26 | 38 |
| 本报告新规则（attribution + 实物回指 + guidePeople） | 17 | 98 | 115 |

B.5 的实物「作者多写 24」少计 1 条：`xianyu-shu` 的 `witness-jizhi` 也在作者列出、实物 attribution 未回指之列。作者多写因此重算为 25，加上反向 1 条，实物合计 26。
