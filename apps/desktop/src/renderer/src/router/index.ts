import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router';

export const APP_ROUTES: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'discover',
    component: () => import('../pages/DiscoverPage.vue'),
  },
  {
    path: '/search',
    name: 'search',
    component: () => import('../pages/SearchPage.vue'),
  },
  {
    path: '/library',
    name: 'library',
    component: () => import('../pages/LibraryPage.vue'),
  },
  {
    path: '/playlists',
    name: 'playlists',
    component: () => import('../pages/PlaylistsPage.vue'),
  },
  {
    path: '/local',
    name: 'local',
    component: () => import('../pages/LocalMusicPage.vue'),
  },
  {
    path: '/player',
    name: 'player',
    component: () => import('../pages/PlayerPage.vue'),
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('../pages/SettingsPage.vue'),
  },
];

export const router = createRouter({
  history: createWebHashHistory(),
  routes: APP_ROUTES,
});
