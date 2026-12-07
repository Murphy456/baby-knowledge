import test from 'node:test';
import assert from 'node:assert/strict';
import {citedSourceIds,bibliographySource} from '../lib/source-policy.ts';
test('all permitted source identifiers are parsed consistently',()=>{assert.deepEqual(citedSourceIds('正文 [a] [s_one] [unknown_id] [链接](https://example.org)'),['a','s_one','unknown_id']);assert.deepEqual(bibliographySource('[来源](https://example.org)（s_one；2026-12-07）'),{id:'s_one',url:'https://example.org'});});
