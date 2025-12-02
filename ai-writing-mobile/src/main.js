import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'

// Vant 组件库
import 'vant/lib/index.css'
import {
  Tabbar,
  TabbarItem,
  NavBar,
  Button,
  Cell,
  CellGroup,
  Card,
  Tag,
  Empty,
  Loading,
  Overlay,
  Toast,
  Dialog,
  Field,
  Form,
  Radio,
  RadioGroup,
  Checkbox,
  CheckboxGroup,
  Stepper,
  Rate,
  Switch,
  Uploader,
  Search,
  Tab,
  Tabs,
  List,
  PullRefresh,
  ActionSheet,
  Popup,
  Picker,
  Calendar,
  Icon,
  Image as VanImage,
  Divider,
  Progress,
  NoticeBar,
  Grid,
  GridItem,
  Badge,
  Collapse,
  CollapseItem,
  SwipeCell
} from 'vant'

const app = createApp(App)

// 注册 Vant 组件
app.use(Tabbar)
app.use(TabbarItem)
app.use(NavBar)
app.use(Button)
app.use(Cell)
app.use(CellGroup)
app.use(Card)
app.use(Tag)
app.use(Empty)
app.use(Loading)
app.use(Overlay)
app.use(Toast)
app.use(Dialog)
app.use(Field)
app.use(Form)
app.use(Radio)
app.use(RadioGroup)
app.use(Checkbox)
app.use(CheckboxGroup)
app.use(Stepper)
app.use(Rate)
app.use(Switch)
app.use(Uploader)
app.use(Search)
app.use(Tab)
app.use(Tabs)
app.use(List)
app.use(PullRefresh)
app.use(ActionSheet)
app.use(Popup)
app.use(Picker)
app.use(Calendar)
app.use(Icon)
app.use(VanImage)
app.use(Divider)
app.use(Progress)
app.use(NoticeBar)
app.use(Grid)
app.use(GridItem)
app.use(Badge)
app.use(Collapse)
app.use(CollapseItem)
app.use(SwipeCell)

// 注册 Pinia 和 Router
app.use(createPinia())
app.use(router)

app.mount('#app')
