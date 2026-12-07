import test from 'node:test';
import assert from 'node:assert/strict';
import {getArticleHeadings,getHelpTarget} from '../lib/article-headings.ts';
test('H2 targets share order with rendering and ignore H3, including CRLF',()=>{
 const body='# 标题\r\n\r\n## 开始\r\n内容\r\n### 细节\r\n\r\n  ## 求助  \r\n正文';
 assert.deepEqual(getArticleHeadings(body),[{id:'section-0',title:'开始'},{id:'section-1',title:'求助'}]);
 assert.deepEqual(getHelpTarget(body,'求助'),{id:'section-1',title:'求助'});
});
test('a moved help section gets its new target and invalid declarations make no empty link',()=>{
 assert.equal(getHelpTarget('## 求助\n说明\n\n## 后续\n内容','求助')?.id,'section-0');
 assert.equal(getHelpTarget('## 后续\n内容\n\n## 求助\n说明','求助')?.id,'section-1');
 assert.equal(getHelpTarget('## 开始\n正文'),undefined);
 assert.equal(getHelpTarget('## 开始\n正文','不存在'),undefined);
 assert.equal(getHelpTarget('## 求助\n一\n\n## 求助\n二','求助'),undefined);
});

test('fullwidth heading spaces preserve the help target order',()=>{const body='##　背景\n内容\n\n## 求助\n联系医生';assert.deepEqual(getArticleHeadings(body),[{id:'section-0',title:'背景'},{id:'section-1',title:'求助'}]);assert.equal(getHelpTarget(body,'求助')?.id,'section-1');});
