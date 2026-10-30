import test from 'node:test';
import assert from 'node:assert/strict';
import {topicFor,shortText} from '../lib/topics.ts';
import {safeHref} from '../lib/policy.ts';
test('respiratory articles are classified as health rather than feeding',()=>assert.equal(topicFor(['respiratory','cough','rsv']).id,'safety'));
test('monthly guides have their own reader label',()=>assert.equal(topicFor(['monthly-guide']).id,'monthly'));
test('article excerpts stop before Markdown tables',()=>assert.equal(shortText('# 标题\n\n## 小标题\n\n这是第一段。\n\n| 列名 | 数量 |\n|---|---|\n| 一 | 二 |'),'这是第一段。'));
test('private reader cross-links preserve preview context and anchors',()=>{assert.equal(safeHref('feeding.md#iron','content/first-year/topics/sleep.md',{'content/first-year/topics/feeding.md':'feeding'},true),'/read/feeding?preview=1#iron');assert.equal(safeHref('/read/feeding','',{},false),'/read/feeding');});
