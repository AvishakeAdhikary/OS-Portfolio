import { createRouter, createWebHashHistory } from 'vue-router';

// App.vue renders the Desktop directly; the routes only carry state (open app, folder path).
import Desktop from '@/components/os/Desktop.vue';

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'desktop',
      component: Desktop,
    },
    {
      path: '/app/:appId',
      name: 'app',
      component: Desktop,
      props: true,
    },
    {
      path: '/computer/:path(.*)*',
      name: 'computer',
      component: Desktop,
      props: true,
    },
    {
      path: '/:catchAll(.*)',
      redirect: '/',
    },
  ],
});

export default router;
