import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/daily/index.vue'
import Weekly from '../views/Weekly.vue'
import Login from '../views/Login.vue'
import TagManage from '../views/TagManage.vue'

const routes = [
  { path: '/', name: 'Home', component: Home },
  { path: '/weekly', name: 'Weekly', component: Weekly },
  { path: '/tags', name: 'TagManage', component: TagManage },
  { path: '/login', name: 'Login', component: Login },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 路由守卫
router.beforeEach((to, _from, next) => {
  const userId = localStorage.getItem('userId')
  if (!userId && to.name !== 'Login') {
    next({ name: 'Login' })
  } else if (userId && to.name === 'Login') {
    next({ name: 'Home' })
  } else {
    next()
  }
})

export default router
