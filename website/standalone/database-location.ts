import path from 'node:path';
export function databaseLocation(config:Record<string,string|undefined>){
 const filename=config.DATABASE_PATH;
 if(config.NODE_ENV==='production'&&(!filename||!path.isAbsolute(filename)))throw Error('A persistent absolute DATABASE_PATH is required.');
 if(config.RAILWAY_PROJECT_ID&&!config.RAILWAY_VOLUME_MOUNT_PATH)throw Error('A Railway persistent volume is required.');
 const resolved=path.resolve(filename||'.standalone/cms.sqlite');
 if(config.RAILWAY_PROJECT_ID){
  const mount=config.RAILWAY_VOLUME_MOUNT_PATH!;
  if(!path.isAbsolute(mount))throw Error('The Railway volume mount must be absolute.');
  const relative=path.relative(path.resolve(mount),resolved);
  if(!relative||relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))throw Error('DATABASE_PATH must be a file inside the Railway volume.');
 }
 return resolved;
}
