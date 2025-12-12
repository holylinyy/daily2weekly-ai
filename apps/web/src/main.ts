import { createApp } from 'vue'
import '@unocss/reset/tailwind-v4.css'
import '@unocss/reset/tailwind-compat.css'
import 'virtual:uno.css'
import './style.css'
import './styles/element/index.scss'
import App from './App.vue'
import router from './router'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

const app = createApp(App)

app.use(router)
app.mount('#app')
