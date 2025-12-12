# Docker部署指南

## 1. 安装Docker

### Windows
1. 下载Docker Desktop安装包：[https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
2. 运行安装程序，按照提示完成安装
3. 安装完成后，启动Docker Desktop
4. 在命令行中运行`docker version`验证安装成功

### Linux
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install -y docker.io

# CentOS/RHEL
sudo yum install -y docker

# 启动Docker服务
sudo systemctl start docker
sudo systemctl enable docker

# 验证安装
sudo docker version
```

## 2. 构建Docker镜像

在项目根目录下运行以下命令：

```bash
docker build -t blog-website .
```

## 3. 运行Docker容器

### 基本运行
```bash
docker run -d -p 3001:3001 --name blog-website blog-website
```

### 挂载数据卷（保留数据库和日志）
```bash
docker run -d -p 3001:3001 \
  -v ./db:/app/db \
  -v ./laccess.log:/app/laccess.log \
  --name blog-website \
  blog-website
```

## 4. 访问应用程序

打开浏览器访问：[http://localhost:3001](http://localhost:3001)

## 5. 管理容器

```bash
# 查看容器状态
docker ps

# 查看容器日志
docker logs -f blog-website

# 停止容器
docker stop blog-website

# 启动容器
docker start blog-website

# 删除容器
docker rm blog-website
```

## 注意事项

1. 确保Docker服务正在运行
2. 项目的入口文件是`bba.js`，不是`app.js`
3. 默认端口是3001，可以通过`-p`参数映射到其他端口
4. 如果需要保留数据库数据，建议使用数据卷挂载
5. 首次运行时会自动初始化数据库

## 容器环境变量

可以通过环境变量配置应用程序：

```bash
docker run -d -p 3001:3001 \
  -e PORT=3001 \
  --name blog-website \
  blog-website
```