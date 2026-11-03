import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {databaseLocation} from '../standalone/database-location.ts';

test('Railway database must be a file inside the mounted volume',()=>{
 const volume=path.resolve('/data'),valid=path.join(volume,'cms.sqlite');
 const config={NODE_ENV:'production',RAILWAY_PROJECT_ID:'test-project',RAILWAY_VOLUME_MOUNT_PATH:volume};
 assert.equal(databaseLocation({...config,DATABASE_PATH:valid}),valid);
 for(const candidate of [path.resolve('/app/cms.sqlite'),path.join(volume+'-other','cms.sqlite'),path.join(volume,'..','outside','cms.sqlite'),volume])assert.throws(()=>databaseLocation({...config,DATABASE_PATH:candidate}));
});

test('production rejects missing volume configuration and relative database paths',()=>{
 assert.throws(()=>databaseLocation({NODE_ENV:'production',DATABASE_PATH:'relative.sqlite'}));
 assert.throws(()=>databaseLocation({NODE_ENV:'production',RAILWAY_PROJECT_ID:'test',DATABASE_PATH:path.resolve('/data/cms.sqlite')}));
});
