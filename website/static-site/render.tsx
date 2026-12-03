import {renderToString} from 'react-dom/server';
import App from './App';
import type {SiteRoute} from '../lib/site-links';
export function render(route:SiteRoute){return renderToString(<App route={route}/>);}
