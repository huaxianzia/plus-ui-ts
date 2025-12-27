import { createWebHistory, createRouter, RouteRecordRaw } from 'vue-router';
import Layout from '@/layout/index.vue';

// 公共路由（不变）
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: '/redirect',
    component: Layout,
    hidden: true,
    children: [
      {
        path: '/redirect/:path(.*)',
        component: () => import('@/views/redirect/index.vue')
      }
    ]
  },
  {
    path: '/social-callback',
    hidden: true,
    component: () => import('@/layout/components/SocialCallback/index.vue')
  },
  {
    path: '/login',
    component: () => import('@/views/login.vue'),
    hidden: true
  },
  {
    path: '/register',
    component: () => import('@/views/register.vue'),
    hidden: true
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/error/404.vue'),
    hidden: true
  },
  {
    path: '/401',
    component: () => import('@/views/error/401.vue'),
    hidden: true
  },
  {
    path: '',
    component: Layout,
    redirect: '/index',
    children: [
      {
        path: '/index',
        component: () => import('@/views/index.vue'),
        name: 'Index',
        meta: { title: '首页', icon: 'dashboard', affix: true }
      }
    ]
  },
  {
    path: '/user',
    component: Layout,
    hidden: true,
    redirect: 'noredirect',
    children: [
      {
        path: 'profile',
        component: () => import('@/views/system/user/profile/index.vue'),
        name: 'Profile',
        meta: { title: '个人中心', icon: 'user' }
      }
    ]
  }
];

// 动态路由（新增敏感词列表子路由）
export const dynamicRoutes: RouteRecordRaw[] = [
  // 敏感词管理（一级菜单）
  {
    path: '/sensitive',
    component: Layout,
    redirect: '/sensitive/log', // 默认跳转至敏感词日志（也可改为 /sensitive/word）
    name: 'Sensitive',
    meta: {
      title: '敏感词管理',
      icon: 'sensitive',
      permissions: ['sensitive:manage']
    },
    children: [
      {
        path: 'log',
        component: () => import('@/views/sensitive/log/index.vue'),
        name: 'SensitiveWordLog',
        meta: {
          title: '敏感词日志',
          icon: 'log',
          permissions: ['sensitive:log:list']
        }
      },
      // 新增：敏感词列表子路由（核心修改）
      {
        path: 'word',
        component: () => import('@/views/sensitive/word/index.vue'),
        name: 'SensitiveWord',
        meta: {
          title: '敏感词列表',
          icon: 'sensitive-word', // 保持和原有图标风格一致，可根据实际图标库调整
          permissions: ['sensitive:word:list']
        }
      }
    ]
  },

  // 系统监控模块（保持不变）
  {
    path: '/monitor',
    component: Layout,
    redirect: '/monitor/operlog',
    name: 'Monitor',
    meta: {
      title: '系统监控',
      icon: 'monitor'
    },
    children: [
      {
        path: 'operlog',
        component: () => import('@/views/monitor/operlog/index.vue'),
        name: 'Operlog',
        meta: { title: '操作日志', icon: 'log', permissions: ['monitor:operlog:list'] }
      }
      // 其他监控子菜单...
    ]
  }
];

// 创建路由
const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_APP_CONTEXT_PATH),
  routes: [...constantRoutes, ...dynamicRoutes],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    return { top: 0 };
  }
});

export default router;