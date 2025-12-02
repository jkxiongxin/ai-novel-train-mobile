# 状态栏适配修复说明

## 问题描述

在移动端 APP 中，顶部状态栏（显示时间、电量、信号的区域）被 APP 页面内容遮挡。

## 问题原因

1. **未配置状态栏插件** - Capacitor 默认不处理状态栏
2. **缺少安全区域适配** - 刘海屏、药丸屏等设备需要特殊处理
3. **Viewport 配置不完整** - 缺少 `viewport-fit=cover` 参数

## 解决方案

### 1. 安装状态栏插件

```bash
npm install @capacitor/status-bar
```

### 2. 在 App.vue 中配置状态栏

**文件**: `src/App.vue`

```javascript
import { StatusBar, Style } from '@capacitor/status-bar'
import { Capacitor } from '@capacitor/core'

// 配置状态栏
const setupStatusBar = async () => {
  if (Capacitor.isNativePlatform()) {
    try {
      // 设置状态栏样式为浅色（深色文字）
      await StatusBar.setStyle({ style: Style.Light })

      // 设置状态栏背景色为白色
      await StatusBar.setBackgroundColor({ color: '#ffffff' })

      // 显示状态栏
      await StatusBar.show()
    } catch (error) {
      console.error('状态栏配置失败:', error)
    }
  }
}

onMounted(() => {
  setupStatusBar()
})
```

### 3. 添加安全区域适配样式

**文件**: `src/App.vue`

```css
#app {
  /* 适配安全区域（刘海屏、药丸屏） */
  padding-top: env(safe-area-inset-top);
  padding-bottom: calc(50px + env(safe-area-inset-bottom));
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
}

/* 确保导航栏不被状态栏遮挡 */
.van-nav-bar {
  padding-top: env(safe-area-inset-top) !important;
}

/* 底部导航栏适配安全区域 */
.van-tabbar {
  padding-bottom: env(safe-area-inset-bottom) !important;
}
```

### 4. 更新 Viewport Meta 标签

**文件**: `index.html`

```html
<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
/>
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
```

**关键参数说明**:
- `viewport-fit=cover`: 允许页面内容延伸到安全区域之外
- `maximum-scale=1.0`: 禁止缩放
- `user-scalable=no`: 禁用用户缩放
- `apple-mobile-web-app-capable`: iOS 全屏模式
- `apple-mobile-web-app-status-bar-style`: iOS 状态栏样式

## 效果

### 修复前
```
┌─────────────────────────┐
│ 20:45  📶 WiFi  🔋 80%  │ ← 状态栏被内容遮挡
├─────────────────────────┤
│ [导航栏标题]            │ ← 导航栏顶到状态栏
│                         │
```

### 修复后
```
┌─────────────────────────┐
│ 20:45  📶 WiFi  🔋 80%  │ ← 状态栏清晰可见
├─────────────────────────┤
│                         │ ← 安全区域留白
│ [导航栏标题]            │
│                         │
```

## 安全区域（Safe Area）说明

### 什么是安全区域？

安全区域是指屏幕上不被系统 UI（状态栏、导航条、刘海、药丸等）遮挡的区域。

### env() CSS 函数

```css
env(safe-area-inset-top)     /* 顶部安全边距 */
env(safe-area-inset-bottom)  /* 底部安全边距 */
env(safe-area-inset-left)    /* 左侧安全边距 */
env(safe-area-inset-right)   /* 右侧安全边距 */
```

### 不同设备的安全区域

**iPhone X 及以上（刘海屏）**:
- `safe-area-inset-top`: ~44px (状态栏 + 刘海)
- `safe-area-inset-bottom`: ~34px (Home 指示条)

**Android 打孔屏**:
- `safe-area-inset-top`: ~24px (状态栏)
- `safe-area-inset-bottom`: ~0px (导航栏另算)

**普通屏幕**:
- 所有值均为 0

## 状态栏插件 API

### 设置样式

```javascript
// 浅色主题（深色文字）
await StatusBar.setStyle({ style: Style.Light })

// 深色主题（浅色文字）
await StatusBar.setStyle({ style: Style.Dark })
```

### 设置背景色

```javascript
// 设置为白色
await StatusBar.setBackgroundColor({ color: '#ffffff' })

// 设置为主题色
await StatusBar.setBackgroundColor({ color: '#1989fa' })
```

### 显示/隐藏

```javascript
// 显示状态栏
await StatusBar.show()

// 隐藏状态栏
await StatusBar.hide()
```

### 获取状态栏信息

```javascript
const info = await StatusBar.getInfo()
console.log(info)
// {
//   visible: true,
//   style: 'LIGHT',
//   color: '#ffffff',
//   overlays: false
// }
```

## 平台差异

### iOS
- ✅ 完整支持所有 API
- ✅ 自动适配刘海屏、药丸屏
- ⚠️ 状态栏样式只能是 `Light` 或 `Dark`

### Android
- ✅ 支持设置背景色
- ✅ 支持显示/隐藏
- ✅ 支持样式设置（Android 6.0+）
- ⚠️ 不同厂商可能有差异

### Web
- ❌ 不支持状态栏 API
- ✅ 安全区域 CSS 在支持的浏览器中有效

## 测试建议

1. **测试不同设备**:
   - iPhone X 及以上（刘海屏）
   - iPhone SE（普通屏）
   - Android 打孔屏
   - Android 水滴屏
   - Android 普通屏

2. **测试不同系统版本**:
   - iOS 14+
   - Android 6.0+

3. **测试不同场景**:
   - 竖屏模式
   - 横屏模式（如果支持）
   - 状态栏隐藏/显示切换
   - 深色/浅色模式

## 常见问题

### Q1: iOS 状态栏还是被遮挡？

**A**: 检查以下项：
1. 确保 `viewport-fit=cover` 已添加
2. 确保 `safe-area-inset-top` 已应用
3. 检查导航栏是否设置了 `position: fixed`

### Q2: Android 状态栏颜色设置不生效？

**A**: Android 版本需要 5.0+ 才支持设置状态栏颜色。

### Q3: Web 版状态栏问题？

**A**: Web 版没有状态栏，代码中已用 `Capacitor.isNativePlatform()` 判断，不影响。

### Q4: 底部导航栏也被遮挡？

**A**: 已添加 `calc(50px + env(safe-area-inset-bottom))` 适配。

## 重新构建和测试

修复后需要重新构建并同步到原生平台：

```bash
# 构建
npm run build

# 同步到 iOS
npm run cap:sync
npx cap open ios

# 同步到 Android
npm run cap:sync
npx cap open android
```

## 相关文件

- `src/App.vue` - 状态栏配置和安全区域样式
- `index.html` - Viewport 配置
- `package.json` - 添加了 @capacitor/status-bar 依赖

## 参考资料

- [Capacitor Status Bar Plugin](https://capacitorjs.com/docs/apis/status-bar)
- [CSS env() Function](https://developer.mozilla.org/en-US/docs/Web/CSS/env)
- [Viewport Fit](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)
- [iOS Safe Area](https://developer.apple.com/design/human-interface-guidelines/layout)

---

**修复完成时间**: 2025-12-01
**状态**: ✅ 已修复
**测试**: ⏳ 需在真机上验证效果
