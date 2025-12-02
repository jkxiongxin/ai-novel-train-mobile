# 常见问题解决方案

## Android 构建问题

### 问题 1：`capacitor.settings.gradle` 文件不存在

**错误信息**：
```
Could not read script '/path/to/android/capacitor.settings.gradle' as it does not exist.
```

**原因**：
Capacitor 7 初始化时没有自动生成这些配置文件。

**解决方案**：
已自动创建以下文件：
- `android/capacitor.settings.gradle`
- `android/app/capacitor.build.gradle`

如果再次遇到，运行：
```bash
npm run cap:sync
```

---

### 问题 2：Java 版本不兼容

**错误信息**：
```
错误: 无效的源发行版：21
```

**原因**：
- Capacitor 7 默认需要 Java 21
- 你的系统安装的是 Java 17

**临时解决方案**（已应用）：
修改以下文件的 Java 版本为 17：
1. `android/app/capacitor.build.gradle`
2. `node_modules/@capacitor/android/capacitor/build.gradle`

**永久解决方案**（推荐）：
升级 Java 到 21：

#### macOS
```bash
# 使用 SDKMAN
curl -s "https://get.sdkman.io" | bash
sdk install java 21.0.1-tem

# 或使用 Homebrew
brew install openjdk@21
```

#### Windows
下载并安装 [OpenJDK 21](https://adoptium.net/)

#### Linux
```bash
sudo apt update
sudo apt install openjdk-21-jdk
```

**注意**：每次运行 `npm install` 后，需要重新修改 `node_modules/@capacitor/android/capacitor/build.gradle` 文件。

更好的方式是创建 patch：
```bash
# 安装 patch-package
npm install --save-dev patch-package

# 修改 node_modules 后创建 patch
npx patch-package @capacitor/android

# 在 package.json 添加脚本
"scripts": {
  "postinstall": "patch-package"
}
```

---

### 问题 3：Android Studio 无法打开项目

**错误信息**：
Gradle sync 失败

**解决方案**：
1. 确保 Java 版本正确（Java 17 或 21）
2. 删除缓存重新同步：
```bash
cd android
rm -rf .gradle build app/build
./gradlew clean
```

3. 在 Android Studio 中：
   - File → Invalidate Caches / Restart
   - Sync Project with Gradle Files

---

### 问题 4：构建很慢

**解决方案**：

1. **修改 Gradle 镜像**（国内用户）

编辑 `android/build.gradle`：
```gradle
allprojects {
    repositories {
        maven { url 'https://maven.aliyun.com/repository/google' }
        maven { url 'https://maven.aliyun.com/repository/public' }
        google()
        mavenCentral()
    }
}
```

2. **增加 Gradle 内存**

编辑 `android/gradle.properties`：
```properties
org.gradle.jvmargs=-Xmx4096m
org.gradle.daemon=true
org.gradle.parallel=true
org.gradle.configureondemand=true
```

---

## iOS 构建问题

### 问题 1：CocoaPods 安装失败

**错误信息**：
```
Error installing CocoaPods
```

**解决方案**：
```bash
# 卸载旧版本
sudo gem uninstall cocoapods

# 使用 Homebrew 安装
brew install cocoapods

# 或使用 gem 安装
sudo gem install cocoapods
```

---

### 问题 2：pod install 失败

**解决方案**：
```bash
cd ios/App
pod deintegrate
pod cache clean --all
pod install --repo-update
```

---

### 问题 3：Xcode 签名错误

**解决方案**：
1. 打开 `ios/App/App.xcworkspace`
2. 选择项目 → Signing & Capabilities
3. 选择你的 Team
4. 确保 Bundle Identifier 唯一
5. 如果是个人开发者账号，只能在真机上运行

---

## Web 开发问题

### 问题 1：Vite 启动报错

**错误信息**：
```
Error: Cannot find module '@rollup/...'
```

**解决方案**：
```bash
rm -rf node_modules package-lock.json
npm install
```

---

### 问题 2：路由 404

**原因**：
使用了 HTML5 History 模式

**解决方案**：
Nginx 配置：
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

---

## API 对接问题

### 问题 1：跨域错误 (CORS)

**错误信息**：
```
Access to XMLHttpRequest ... has been blocked by CORS policy
```

**解决方案**：

**开发环境**：在后端添加 CORS 头
```javascript
// Express.js 示例
const cors = require('cors');
app.use(cors({
  origin: 'http://localhost:5173'
}));
```

**生产环境**：Nginx 代理
```nginx
location /api {
    proxy_pass http://backend-server;
    add_header Access-Control-Allow-Origin *;
}
```

---

### 问题 2：API 请求超时

**解决方案**：

修改 `src/api/request.js`：
```javascript
const request = axios.create({
  baseURL: BASE_URL,
  timeout: 60000, // 增加到 60 秒
})
```

---

## Capacitor 原生功能问题

### 问题 1：插件未生效

**解决方案**：
```bash
npm install
npm run build
npx cap sync
```

---

### 问题 2：真机调试白屏

**检查项**：
1. 确保 Web 资源已构建：`npm run build`
2. 确保已同步：`npx cap sync`
3. 检查 `capacitor.config.json` 配置
4. 查看原生日志（Xcode Console / Android Logcat）

---

## 性能优化

### 打包体积过大

**解决方案**：

1. **按需引入 Vant 组件**

编辑 `src/main.js`，只注册用到的组件。

2. **路由懒加载**

已配置，无需额外操作。

3. **图片压缩**

使用 [TinyPNG](https://tinypng.com/) 压缩图片。

4. **分析打包体积**

```bash
npm install --save-dev rollup-plugin-visualizer
```

编辑 `vite.config.js`：
```javascript
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({
  plugins: [
    vue(),
    visualizer()
  ]
})
```

---

## 开发环境配置

### 推荐工具链版本

- **Node.js**: 20.x 或 22.x
- **npm**: 10.x
- **Java**: 17 或 21
- **Android Studio**: 2023.1.1+
- **Xcode**: 14+ (macOS)

### 环境检查命令

```bash
node -v
npm -v
java -version
npx cap doctor
```

---

## 获取帮助

如果以上方案无法解决问题：

1. 查看项目文档：
   - `README.md`
   - `DEPLOYMENT_GUIDE.md`
   - `PROJECT_SETUP_SUMMARY.md`

2. 官方文档：
   - [Capacitor](https://capacitorjs.com/docs)
   - [Vite](https://vitejs.dev/)
   - [Vue 3](https://cn.vuejs.org/)
   - [Vant 4](https://vant-ui.github.io/vant/)

3. 社区支持：
   - [Capacitor GitHub Issues](https://github.com/ionic-team/capacitor/issues)
   - [Vue Forum](https://forum.vuejs.org/)
   - [Stack Overflow](https://stackoverflow.com/)

---

**最后更新**: 2025-12-01
