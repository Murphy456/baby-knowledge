import test from 'node:test';
import assert from 'node:assert/strict';
import {siteHref,routeForPath} from '../lib/site-links.ts';
test('project navigation preserves query/anchors and prefixes internal links once',()=>{
 assert.equal(siteHref('/read/milk?preview=1#section-0','/baby-knowledge'),'/baby-knowledge/read/milk?preview=1#section-0');
 assert.equal(siteHref('/#library','/baby-knowledge'),'/baby-knowledge/#library');
 assert.equal(siteHref('/baby-knowledge/read/milk/','/baby-knowledge'),'/baby-knowledge/read/milk/');
 assert.equal(siteHref('#section-0','/baby-knowledge'),'#section-0');
 assert.equal(siteHref('https://example.org/x','/baby-knowledge'),'https://example.org/x');
 assert.equal(siteHref('/read/milk',''),'/read/milk');
});
test('direct article URLs and trailing slashes resolve without SPA rewrites',()=>{
 assert.deepEqual(routeForPath('/baby-knowledge/','/baby-knowledge'),{kind:'home'});
 assert.deepEqual(routeForPath('/baby-knowledge/read/milk/','/baby-knowledge'),{kind:'article',id:'milk'});
 for(const p of ['/other/','/baby-knowledge/admin','/baby-knowledge/read/%2Fescape/','/baby-knowledge/read/bad%ZZ/'])assert.deepEqual(routeForPath(p,'/baby-knowledge'),{kind:'not-found'});
});

test('direct index.html home and article files hydrate to their actual routes',()=>{assert.deepEqual(routeForPath('/baby-knowledge/index.html','/baby-knowledge'),{kind:'home'});assert.deepEqual(routeForPath('/baby-knowledge/read/feeding/index.html','/baby-knowledge'),{kind:'article',id:'feeding'});});
