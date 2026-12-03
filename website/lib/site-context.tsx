'use client';
import {createContext,useContext} from 'react';
import type {PublicCatalog} from './static-publication';
import {siteHref} from './site-links';
export const SiteContext=createContext<{basePath:string;collection?:PublicCatalog}>({basePath:''});
export function useSite(){const site=useContext(SiteContext);return {...site,href:(path:string)=>siteHref(path,site.basePath)};}
