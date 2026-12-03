import {hydrateRoot} from 'react-dom/client';
import App from './App';
import {routeForPath} from '../lib/site-links';
import config from './publication.json';
import '../app/globals.css';
hydrateRoot(document.getElementById('root')!,<App route={routeForPath(window.location.pathname,config.basePath)}/>);
