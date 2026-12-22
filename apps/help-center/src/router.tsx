import { stringifySearchWith } from '@tanstack/react-router';
import { createZiteRouter } from 'zitejs/start';
import { routeTree } from './routeTree.gen';

export function getRouter() {
  return createZiteRouter({
    routeTree,
    defaultPreload: 'intent',
    // The default quotes a string that looks like JSON, so a search for 404 read ?q=%22404%22.
    stringifySearch: stringifySearchWith(JSON.stringify),
  });
}
