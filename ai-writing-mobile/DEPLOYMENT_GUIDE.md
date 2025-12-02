# 部署指南

## 📱 iOS 部署

### 前置要求
- macOS 操作系统
- Xcode 14+
- Apple 开发者账号（真机测试和发布需要）
- CocoaPods（依赖管理工具）

### 步骤 1：安装 CocoaPods（如果未安装）

```bash
sudo gem install cocoapods
```

### 步骤 2：安装 iOS 依赖

```bash
cd ios/App
pod install
cd ../..
```

### 步骤 3：构建并同步

```bash
npm run build
npx cap sync ios
```

### 步骤 4：打开 Xcode

```bash
npx cap open ios
```

### 步骤 5：配置签名

1. 在 Xcode 中选择项目 `App`
2. 选择 `Signing & Capabilities`
3. 选择你的开发团队（Team）
4. 确保 Bundle Identifier 唯一（如：`com.yourcompany.aiwriting`）

### 步骤 6：真机测试

1. 连接 iPhone 到电脑
2. 在 Xcode 顶部选择你的设备
3. 点击运行按钮（▶️）
4. 首次运行需要在手机 `设置 → 通用 → VPN与设备管理` 中信任开发者

### 步骤 7：发布到 App Store

#### 创建 Archive

1. 在 Xcode 菜单选择 `Product → Archive`
2. 等待打包完成
3. 在 Organizer 窗口选择刚创建的 Archive
4. 点击 `Distribute App`

#### 上传到 App Store Connect

1. 选择 `App Store Connect`
2. 选择 `Upload`
3. 按提示完成上传
4. 登录 [App Store Connect](https://appstoreconnect.apple.com/)
5. 选择应用，创建新版本
6. 填写版本信息、截图、描述等
7. 提交审核

### 常见问题

**Q: CocoaPods 安装失败**
```bash
# 使用 Homebrew 安装
brew install cocoapods
```

**Q: pod install 报错**
```bash
# 更新 CocoaPods 仓库
pod repo update
# 清理缓存重试
pod cache clean --all
pod install
```

**Q: 真机运行提示签名错误**
- 确保 Bundle ID 唯一
- 确保选择了正确的 Team
- 检查证书是否有效

---

## 🤖 Android 部署

### 前置要求
- Android Studio Hedgehog | 2023.1.1+
- JDK 17+
- Android SDK 33+

### 步骤 1：安装 Android Studio

下载地址：https://developer.android.com/studio

### 步骤 2：配置环境变量（如果未配置）

#### macOS/Linux
在 `~/.bash_profile` 或 `~/.zshrc` 中添加：

```bash
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/tools/bin
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

然后执行：
```bash
source ~/.zshrc  # 或 source ~/.bash_profile
```

#### Windows
添加系统环境变量：
- `ANDROID_HOME` = `C:\Users\YourName\AppData\Local\Android\Sdk`
- 添加到 PATH：`%ANDROID_HOME%\platform-tools`

### 步骤 3：构建并同步

```bash
npm run build
npx cap sync android
```

### 步骤 4：打开 Android Studio

```bash
npx cap open android
```

### 步骤 5：配置应用信息

编辑 `android/app/build.gradle`：

```gradle
android {
    defaultConfig {
        applicationId "com.yourcompany.aiwriting"  // 修改为你的包名
        minSdk 22
        targetSdk 34
        versionCode 1
        versionName "1.0.0"
    }
}
```

### 步骤 6：测试运行

#### 使用模拟器
1. 在 Android Studio 中创建 AVD（Android Virtual Device）
2. 点击运行按钮（▶️）

#### 使用真机
1. 手机开启开发者模式和 USB 调试
2. 连接手机到电脑
3. 在 Android Studio 中选择设备并运行

### 步骤 7：生成签名密钥（发布前）

```bash
# 生成密钥
keytool -genkey -v -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000

# 将密钥文件移动到 android/app 目录
mv my-release-key.keystore android/app/
```

### 步骤 8：配置签名

创建 `android/key.properties`：

```properties
storePassword=你的密钥密码
keyPassword=你的别名密码
keyAlias=my-key-alias
storeFile=my-release-key.keystore
```

修改 `android/app/build.gradle`：

```gradle
// 在 android {} 块之前添加
def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file('key.properties')
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

android {
    ...

    signingConfigs {
        release {
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
            storeFile file(keystoreProperties['storeFile'])
            storePassword keystoreProperties['storePassword']
        }
    }

    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}
```

### 步骤 9：构建发布版本

#### 方式 1：使用命令行

```bash
cd android
./gradlew assembleRelease
```

生成的 APK 位于：
`android/app/build/outputs/apk/release/app-release.apk`

#### 方式 2：使用 Android Studio

1. 选择菜单 `Build → Generate Signed Bundle / APK`
2. 选择 `APK` 或 `Android App Bundle`
3. 选择密钥文件和密码
4. 选择 `release` 构建类型
5. 点击 `Finish`

### 步骤 10：发布到 Google Play（可选）

1. 注册 [Google Play Console](https://play.google.com/console)
2. 创建应用
3. 上传 AAB 文件（推荐）或 APK
4. 填写应用详情、截图、分类等
5. 提交审核

### 常见问题

**Q: Gradle 下载很慢**
```bash
# 修改 android/build.gradle
repositories {
    maven { url 'https://maven.aliyun.com/repository/google' }
    maven { url 'https://maven.aliyun.com/repository/public' }
    google()
    mavenCentral()
}
```

**Q: 真机运行白屏**
- 检查 `capacitor.config.json` 中的 `server.url` 是否正确
- 检查网络权限配置

**Q: APK 安装提示不安全**
- 正常现象，未签名的 debug 版本会提示
- 使用正式签名后不会提示

---

## 🌐 Web 部署

### 构建生产版本

```bash
npm run build
```

生成的文件在 `dist` 目录。

### 部署到静态服务器

#### Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # 启用 gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
```

#### 部署到 Vercel

1. 安装 Vercel CLI：
```bash
npm i -g vercel
```

2. 部署：
```bash
cd dist
vercel --prod
```

#### 部署到 Netlify

1. 在 Netlify 网站创建新项目
2. 连接 Git 仓库
3. 配置构建命令：`npm run build`
4. 发布目录：`dist`

---

## 🔄 持续集成/部署（CI/CD）

### GitHub Actions 示例

创建 `.github/workflows/deploy.yml`：

```yaml
name: Build and Deploy

on:
  push:
    branches: [ main ]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v3

    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '20'

    - name: Install dependencies
      run: npm ci

    - name: Build
      run: npm run build

    - name: Deploy to Vercel
      run: |
        npm i -g vercel
        cd dist
        vercel --prod --token ${{ secrets.VERCEL_TOKEN }}
```

---

## 📊 环境配置清单

### 开发环境
- ✅ Node.js 16+
- ✅ npm 或 yarn
- ✅ Git

### iOS 开发
- ✅ macOS
- ✅ Xcode 14+
- ✅ CocoaPods
- ✅ Apple Developer Account

### Android 开发
- ✅ Android Studio
- ✅ JDK 17+
- ✅ Android SDK 33+

---

## 🚀 发布前检查清单

### 通用
- [ ] 更新版本号（package.json）
- [ ] 测试所有核心功能
- [ ] 检查 API 地址配置（生产环境）
- [ ] 优化资源文件大小
- [ ] 检查控制台无严重错误

### iOS
- [ ] 配置正确的 Bundle ID
- [ ] 配置应用图标和启动页
- [ ] 配置隐私权限描述
- [ ] 测试真机运行
- [ ] 准备应用截图（多尺寸）
- [ ] 准备 App Store 描述文本

### Android
- [ ] 配置正确的 applicationId
- [ ] 配置应用图标和启动页
- [ ] 配置权限声明
- [ ] 生成签名密钥
- [ ] 测试真机运行
- [ ] 准备应用截图
- [ ] 准备 Google Play 描述文本

---

## 📞 帮助资源

- [Capacitor 官方文档](https://capacitorjs.com/docs)
- [iOS 发布指南](https://capacitorjs.com/docs/ios/deploying-to-app-store)
- [Android 发布指南](https://capacitorjs.com/docs/android/deploying-to-google-play)
- [App Store Connect 帮助](https://help.apple.com/app-store-connect/)
- [Google Play Console 帮助](https://support.google.com/googleplay/android-developer)

---

**更新时间**: 2025-12-01
