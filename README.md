# 博客系统部署手册

## 环境要求

- **Node.js**: v20.0.0 或以上版本
- **npm**: v10.0.0 或以上版本
- **操作系统**: Windows, macOS, Linux

## 安装步骤

### 1. 检查环境

在命令行中执行以下命令，检查Node.js和npm版本：

```bash
node -v
npm -v
```

确保输出的版本号满足环境要求。如果不满足，请先升级Node.js和npm。

### 2. 获取项目代码

将项目代码复制到您的服务器或本地环境。

### 3. 安装依赖

进入项目根目录，执行以下命令安装项目依赖：

```bash
cd /path/to/project
npm install --production
```

## 项目结构说明

```
├── bba.js               # 项目入口文件
├── package.json         # 项目依赖配置
├── package-lock.json    # 依赖版本锁定文件
├── db/                  # 数据库相关文件
│   ├── database.js      # 数据库连接配置
│   ├── init.sql         # 数据库初始化脚本
│   └── blog.db          # SQLite数据库文件
├── routes/              # 路由文件
│   ├── admin.js         # 管理后台路由
│   └── api.js           # API路由
├── views/               # 视图模板
│   ├── admin/           # 管理后台视图
│   └── index.ejs        # 首页视图
├── public/              # 静态资源
│   ├── css/             # CSS文件
│   ├── images/          # 图片资源
│   └── js/              # JavaScript文件
└── middlewares/         # 中间件
```

## 配置说明

### 1. 端口配置

默认端口为3001。如需修改端口，请在`bba.js`文件中修改以下代码：

```javascript
const PORT = process.env.PORT || 3001;
```

您也可以通过环境变量设置端口：

```bash
PORT=8080 node bba.js
```

### 2. 数据库配置

项目默认使用SQLite数据库，数据库文件位于`db/blog.db`。如需修改数据库配置，请在`db/database.js`文件中进行修改。

### 3. 会话配置

会话配置位于`bba.js`文件中：

```javascript
app.use(session({
    secret: 'blog_admin_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // 生产环境中应该设置为true
        httpOnly: true,
        maxAge: 86400000 // 24小时过期
    }
}));
```

生产环境中，请将`secure`设置为`true`，并更改`secret`为更安全的值。

## 启动方式

### 开发环境启动

```bash
npm run dev
```

此命令使用nodemon启动服务器，代码修改后会自动重启。

### 生产环境启动

```bash
npm start
```

或直接使用node命令：

```bash
node bba.js
```

## 访问地址

服务器启动后，可通过以下地址访问：

- **博客首页**: http://localhost:3001
- **管理后台**: http://localhost:3001/admin
- **API接口**: http://localhost:3001/api

## 功能说明

### 博客功能

- 文章列表展示
- 文章分类
- 文章搜索
- 文章详情查看
- 随机名言展示

### 管理后台功能

- 文章管理（发布、编辑、删除）
- 分类管理
- 关键词管理
- 日志管理

## 常见问题及解决方案

### 1. 依赖安装失败

**问题**：执行`npm install`时出现依赖安装失败的情况。

**解决方案**：
- 确保npm版本符合要求（v10.0.0+）
- 尝试清理npm缓存：`npm cache clean --force`
- 使用淘宝镜像：`npm config set registry https://registry.npmmirror.com`

### 2. 数据库连接失败

**问题**：服务器启动时提示数据库连接失败。

**解决方案**：
- 确保SQLite数据库文件路径正确
- 检查数据库文件权限
- 尝试重新初始化数据库：`npm run init-db`

### 3. 端口被占用

**问题**：启动服务器时提示端口已被占用。

**解决方案**：
- 使用其他端口：`PORT=3002 node bba.js`
- 查找并关闭占用端口的进程

## 安全建议

1. 生产环境中，确保使用HTTPS协议

2. 定期备份数据库文件

3. 不要在代码中硬编码敏感信息

4. 定期更新依赖包，修复安全漏洞

5. 配置适当的访问权限

## 效果图片

前端

![image-20251213200457550](C:\Users\Suykm\Desktop\bba\b\image-20251213200457550.png)

![image-20251213200559589](C:\Users\Suykm\Desktop\bba\b\image-20251213200559589.png)

![image-20251213200633364](C:\Users\Suykm\Desktop\bba\b\image-20251213200633364.png)

后端

![image-20251213200352909](C:\Users\Suykm\Desktop\bba\b\image-20251213200352909.png)

## ![image-20251213200437471](C:\Users\Suykm\Desktop\bba\b\image-20251213200437471.png)更新日志

- v1.0.0: 初始版本，实现基本博客功能和管理后台

---

部署完成后，您的博客系统即可正常运行。如有其他问题，请查阅项目文档或联系技术支持。# 博客系统部署手册

## 环境要求

- **Node.js**: v20.0.0 或以上版本
- **npm**: v10.0.0 或以上版本
- **操作系统**: Windows, macOS, Linux

## 安装步骤

### 1. 检查环境

在命令行中执行以下命令，检查Node.js和npm版本：

```bash
node -v
npm -v
```

确保输出的版本号满足环境要求。如果不满足，请先升级Node.js和npm。

### 2. 获取项目代码

将项目代码复制到您的服务器或本地环境。

### 3. 安装依赖

进入项目根目录，执行以下命令安装项目依赖：

```bash
cd /path/to/project
npm install --production
```

## 项目结构说明

```
├── bba.js               # 项目入口文件
├── package.json         # 项目依赖配置
├── package-lock.json    # 依赖版本锁定文件
├── db/                  # 数据库相关文件
│   ├── database.js      # 数据库连接配置
│   ├── init.sql         # 数据库初始化脚本
│   └── blog.db          # SQLite数据库文件
├── routes/              # 路由文件
│   ├── admin.js         # 管理后台路由
│   └── api.js           # API路由
├── views/               # 视图模板
│   ├── admin/           # 管理后台视图
│   └── index.ejs        # 首页视图
├── public/              # 静态资源
│   ├── css/             # CSS文件
│   ├── images/          # 图片资源
│   └── js/              # JavaScript文件
└── middlewares/         # 中间件
```

## 配置说明

### 1. 端口配置

默认端口为3001。如需修改端口，请在`bba.js`文件中修改以下代码：

```javascript
const PORT = process.env.PORT || 3001;
```

您也可以通过环境变量设置端口：

```bash
PORT=8080 node bba.js
```

### 2. 数据库配置

项目默认使用SQLite数据库，数据库文件位于`db/blog.db`。如需修改数据库配置，请在`db/database.js`文件中进行修改。

### 3. 会话配置

会话配置位于`bba.js`文件中：

```javascript
app.use(session({
    secret: 'blog_admin_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // 生产环境中应该设置为true
        httpOnly: true,
        maxAge: 86400000 // 24小时过期
    }
}));
```

生产环境中，请将`secure`设置为`true`，并更改`secret`为更安全的值。

## 启动方式

### 开发环境启动

```bash
npm run dev
```

此命令使用nodemon启动服务器，代码修改后会自动重启。

### 生产环境启动

```bash
npm start
```

或直接使用node命令：

```bash
node bba.js
```

## 访问地址

服务器启动后，可通过以下地址访问：

- **博客首页**: http://localhost:3001
- **管理后台**: http://localhost:3001/admin
- **API接口**: http://localhost:3001/api

## 功能说明

### 博客功能

- 文章列表展示
- 文章分类
- 文章搜索
- 文章详情查看
- 随机名言展示

### 管理后台功能

- 文章管理（发布、编辑、删除）
- 分类管理
- 关键词管理
- 日志管理

## 常见问题及解决方案

### 1. 依赖安装失败

**问题**：执行`npm install`时出现依赖安装失败的情况。

**解决方案**：
- 确保npm版本符合要求（v10.0.0+）
- 尝试清理npm缓存：`npm cache clean --force`
- 使用淘宝镜像：`npm config set registry https://registry.npmmirror.com`

### 2. 数据库连接失败

**问题**：服务器启动时提示数据库连接失败。

**解决方案**：
- 确保SQLite数据库文件路径正确
- 检查数据库文件权限
- 尝试重新初始化数据库：`npm run init-db`

### 3. 端口被占用

**问题**：启动服务器时提示端口已被占用。

**解决方案**：
- 使用其他端口：`PORT=3002 node bba.js`
- 查找并关闭占用端口的进程

## 安全建议

1. 生产环境中，确保使用HTTPS协议

2. 定期备份数据库文件

3. 不要在代码中硬编码敏感信息

4. 定期更新依赖包，修复安全漏洞

5. 配置适当的访问权限

## 效果图片

前端

![image-20251213200457550](C:\Users\Suykm\Desktop\bba\b\image-20251213200457550.png)

![image-20251213200559589](C:\Users\Suykm\Desktop\bba\b\image-20251213200559589.png)

![image-20251213200633364](C:\Users\Suykm\Desktop\bba\b\image-20251213200633364.png)

后端

![image-20251213200352909](C:\Users\Suykm\Desktop\bba\b\image-20251213200352909.png)

## ![image-20251213200437471](C:\Users\Suykm\Desktop\bba\b\image-20251213200437471.png)更新日志

- v1.0.0: 初始版本，实现基本博客功能和管理后台

---

部署完成后，您的博客系统即可正常运行。如有其他问题，请查阅项目文档或联系技术支持。# 博客系统部署手册

## 环境要求

- **Node.js**: v20.0.0 或以上版本
- **npm**: v10.0.0 或以上版本
- **操作系统**: Windows, macOS, Linux

## 安装步骤

### 1. 检查环境

在命令行中执行以下命令，检查Node.js和npm版本：

```bash
node -v
npm -v
```

确保输出的版本号满足环境要求。如果不满足，请先升级Node.js和npm。

### 2. 获取项目代码

将项目代码复制到您的服务器或本地环境。

### 3. 安装依赖

进入项目根目录，执行以下命令安装项目依赖：

```bash
cd /path/to/project
npm install --production
```

## 项目结构说明

```
├── bba.js               # 项目入口文件
├── package.json         # 项目依赖配置
├── package-lock.json    # 依赖版本锁定文件
├── db/                  # 数据库相关文件
│   ├── database.js      # 数据库连接配置
│   ├── init.sql         # 数据库初始化脚本
│   └── blog.db          # SQLite数据库文件
├── routes/              # 路由文件
│   ├── admin.js         # 管理后台路由
│   └── api.js           # API路由
├── views/               # 视图模板
│   ├── admin/           # 管理后台视图
│   └── index.ejs        # 首页视图
├── public/              # 静态资源
│   ├── css/             # CSS文件
│   ├── images/          # 图片资源
│   └── js/              # JavaScript文件
└── middlewares/         # 中间件
```

## 配置说明

### 1. 端口配置

默认端口为3001。如需修改端口，请在`bba.js`文件中修改以下代码：

```javascript
const PORT = process.env.PORT || 3001;
```

您也可以通过环境变量设置端口：

```bash
PORT=8080 node bba.js
```

### 2. 数据库配置

项目默认使用SQLite数据库，数据库文件位于`db/blog.db`。如需修改数据库配置，请在`db/database.js`文件中进行修改。

### 3. 会话配置

会话配置位于`bba.js`文件中：

```javascript
app.use(session({
    secret: 'blog_admin_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // 生产环境中应该设置为true
        httpOnly: true,
        maxAge: 86400000 // 24小时过期
    }
}));
```

生产环境中，请将`secure`设置为`true`，并更改`secret`为更安全的值。

## 启动方式

### 开发环境启动

```bash
npm run dev
```

此命令使用nodemon启动服务器，代码修改后会自动重启。

### 生产环境启动

```bash
npm start
```

或直接使用node命令：

```bash
node bba.js
```

## 访问地址

服务器启动后，可通过以下地址访问：

- **博客首页**: http://localhost:3001
- **管理后台**: http://localhost:3001/admin
- **API接口**: http://localhost:3001/api

## 功能说明

### 博客功能

- 文章列表展示
- 文章分类
- 文章搜索
- 文章详情查看
- 随机名言展示

### 管理后台功能

- 文章管理（发布、编辑、删除）
- 分类管理
- 关键词管理
- 日志管理

## 常见问题及解决方案

### 1. 依赖安装失败

**问题**：执行`npm install`时出现依赖安装失败的情况。

**解决方案**：
- 确保npm版本符合要求（v10.0.0+）
- 尝试清理npm缓存：`npm cache clean --force`
- 使用淘宝镜像：`npm config set registry https://registry.npmmirror.com`

### 2. 数据库连接失败

**问题**：服务器启动时提示数据库连接失败。

**解决方案**：
- 确保SQLite数据库文件路径正确
- 检查数据库文件权限
- 尝试重新初始化数据库：`npm run init-db`

### 3. 端口被占用

**问题**：启动服务器时提示端口已被占用。

**解决方案**：
- 使用其他端口：`PORT=3002 node bba.js`
- 查找并关闭占用端口的进程

## 安全建议

1. 生产环境中，确保使用HTTPS协议

2. 定期备份数据库文件

3. 不要在代码中硬编码敏感信息

4. 定期更新依赖包，修复安全漏洞

5. 配置适当的访问权限

## 效果图片

前端
<img width="2549" height="1352" alt="image-20251213200457550" src="https://github.com/user-attachments/assets/b4296f31-998e-4613-9e0f-33a86f2139d1" />
<img width="2553" height="1329" alt="image-20251213200633364" src="https://github.com/user-attachments/assets/0b48541f-d71e-4794-8b0c-603ccc6a3c51" />
<img width="2549" height="1352" alt="image-20251213200559589" src="https://github.com/user-attachments/assets/6fb068af-5a4a-4af0-9735-3467cc1b80d0" />

后端
<img width="2549" height="1352" alt="image-20251213200352909" src="https://github.com/user-attachments/assets/48c24565-8328-4b37-ba16-fd903de9a291" />
<img width="2549" height="1352" alt="image-20251213200437471" src="https://github.com/user-attachments/assets/11c4776b-dcf6-48b3-a061-d671a11d422c" />


##更新日志

- v1.0.0: 初始版本，实现基本博客功能和管理后台

---

部署完成后，您的博客系统即可正常运行。如有其他问题，请查阅项目文档或联系技术支持。
