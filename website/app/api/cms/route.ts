import {getCmsContext} from '@cms-runtime';
import {createCmsHandlers} from '../../../lib/cms-http';
import catalog from '../../../data/catalog.json';
export const dynamic='force-dynamic';
const handlers=createCmsHandlers(getCmsContext,catalog);
export const GET=handlers.GET;
export const POST=handlers.POST;
