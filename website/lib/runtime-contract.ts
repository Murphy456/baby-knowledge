import type {Database} from './repository';
import type {Actor,Identity} from './types';
export interface CmsContext {
 db:Database;user:Identity|null;ownerEmail:string;origin:string;
 auth:{mode:'sites'|'password';loginUrl:string;loginLabel:string;logoutUrl:string};
 invite?:(actor:Actor,email:string)=>string;
}
