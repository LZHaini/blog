const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const https = require('https');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const { initDatabase } = require('./db/database');
const { Category } = require('./models/Category');
const { Post } = require('./models/Post');
const visitLogger = require('./middlewares/visitLogger');
const errorHandler = require('./middlewares/errorHandler');
const accessLogger = require('./middlewares/accessLogger');
// 导入API路由和管理后台路由
const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3001;

// 设置模板引擎
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 中间件 - 访问日志记录应该放在最前面以捕获所有请求
app.use(accessLogger);
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(cookieParser()); // 添加cookie-parser中间件
app.use(express.static(path.join(__dirname, 'public')));
app.use('/admin/public', express.static(path.join(__dirname, 'views', 'admin', 'public')));
app.use(visitLogger);

// 会话管理配置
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

// 获取images目录下的所有图片
// 获取随机名言
async function getRandomQuote() {
    try {
        // 先尝试从API获取
        const quote = await new Promise((resolve, reject) => {
            const options = {
                hostname: 'v.api.aa1.cn',
                path: '/api/api-wenan-mingrenmingyan/index.php?aa1=json',
                method: 'GET',
                timeout: 5000
            };

            const req = https.request(options, res => {
                let data = '';
                res.on('data', chunk => {
                    data += chunk;
                });
                res.on('end', () => {
                    try {
                        const parsedData = JSON.parse(data);
                        resolve(parsedData[0]?.mingrenmingyan || parsedData.mingrenmingyan || parsedData.content || parsedData.quote || '');
                    } catch (parseError) {
                        // 如果解析失败，返回空字符串
                        resolve('');
                    }
                });
            });

            req.on('error', err => {
                // API请求失败，返回空字符串
                resolve('');
            });

            req.on('timeout', () => {
                req.destroy();
                resolve('');
            });

            req.end();
        });

        // 如果API返回有效数据，使用它
        if (quote && quote.trim()) {
            return quote;
        }

        // 否则使用本地备用名言
        const localQuotes = [
            "生活不止眼前的苟且，还有诗和远方。",
            "人生如逆旅，我亦是行人。",
            "天生我材必有用，千金散尽还复来。",
            "路漫漫其修远兮，吾将上下而求索。",
            "少年易学老难成，一寸光阴不可轻。",
            "读书破万卷，下笔如有神。",
            "海内存知己，天涯若比邻。",
            "莫愁前路无知己，天下谁人不识君。",
            "春眠不觉晓，处处闻啼鸟。",
            "长风破浪会有时，直挂云帆济沧海。"
        ];
        return localQuotes[Math.floor(Math.random() * localQuotes.length)];
    } catch (error) {
        console.error('Failed to fetch quote:', error);
        return '知识就是力量。';
    }
}

// 获取图片列表
async function getImageList() {
    try {
        const imageDir = path.join(__dirname, 'public', 'images');
        const files = await fs.readdir(imageDir);
        return files.filter(file => /\.(jpg|jpeg|png|gif|webp)$/i.test(file));
    } catch (error) {
        console.error('Failed to read image directory:', error);
        return ['bg.jpg'];
    }
}

// 路由

// 首页
app.get('/', (req, res) => {
    const { category, page = 1, q } = req.query;
    const pageSize = 10;
    
    // 获取分类
    Category.getAll().then(categories => {
        const selectedCategory = category || categories[0]?.id;
        
        // 获取文章
        let postsPromise;
        if (q) {
            // 搜索模式
            postsPromise = Post.search(q, page, pageSize);
        } else {
            // 分类筛选模式
            postsPromise = Promise.resolve(Post.getAll({
                page: page,
                pageSize: pageSize,
                category_id: selectedCategory
            }));
        }
        
        postsPromise.then(postsData => {
            // 获取随机名言和图片列表
            Promise.all([getRandomQuote(), getImageList()])
                .then(([quote, images]) => {
                    // 处理关键词 (如果模型支持)
                    const processKeywords = () => {
                        if (Post.getKeywordsByPostId && postsData.posts) {
                            const keywordPromises = postsData.posts.map(post => {
                                return Post.getKeywordsByPostId(post.id)
                                        .then(keywords => {
                                            post.keywords = keywords;
                                            return post;
                                        })
                                    .catch(e => {
                                        console.log('Keyword feature not available');
                                        return post;
                                    });
                            });
                            return Promise.all(keywordPromises);
                        }
                        return Promise.resolve(postsData.posts);
                    };
                    
                    processKeywords().then(processedPosts => {
                        // 计算分页
                        const pagination = {
                            page: postsData.page,
                            totalPages: postsData.totalPages,
                            totalItems: postsData.total
                        };
                        
                        res.render('index', {
                            categories,
                            selectedCategory,
                            posts: processedPosts,
                            pagination,
                            quote,
                            images,
                            searchKeyword: q
                        });
                    });
                });
        }).catch(error => {
            console.error('获取文章失败:', error);
            res.status(500).render('error', {
                statusCode: 500,
                message: '获取首页数据失败',
                error: error.message
            });
        });
    }).catch(error => {
        console.error('Error on home page:', error);
        res.status(500).render('error', {
            statusCode: 500,
            message: '获取首页数据失败',
            error: error.message
        });
    });
})

// 搜索路由
app.get('/search', async (req, res) => {
    // 重定向到首页，使用查询参数进行搜索
    const query = req.query.q || '';
    res.redirect(`/?q=${encodeURIComponent(query)}`);
})

// 文章详情页
app.get('/post/:id', async (req, res) => {
    try {
        const postId = req.params.id;
        
        // 验证ID格式
        if (!/^\d+$/.test(postId)) {
            return res.status(400).render('error', { 
                statusCode: 400, 
                message: '无效的文章ID格式' 
            });
        }
        
        const post = await Post.getById(postId);
        
        if (!post) {
            return res.status(404).render('error', {
                statusCode: 404,
                message: '文章不存在或已被删除'
            });
        }
        
        // 并行获取数据，提高性能
        const [categories, images] = await Promise.all([
            Category.getAll(),
            getImageList()
        ]);
        
        // 获取关键词 (如果模型支持)
        if (Post.getKeywordsByPostId) {
            try {
                const keywords = await Post.getKeywordsByPostId(postId);
                // 直接使用keywords数组，因为getKeywordsByPostId已经返回了名称数组
                post.keywords = keywords;
            } catch (e) {
                console.log('Keyword feature not available:', e);
            }
        }
        
        // 格式化发布时间为更友好的格式
        if (post.created_at) {
            post.formattedDate = new Date(post.created_at).toLocaleString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
        
        res.render('post', {
            post,
            categories,
            images,
            isDarkMode: req.cookies?.theme === 'dark',
            bgImage: req.cookies?.bgImage || '/images/bg.jpg'
        });
    } catch (error) {
        console.error('Error on post page:', error);
        res.status(500).render('error', {
            statusCode: 500,
            message: '获取文章详情失败',
            error: error.message
        });
    }
})

// 集成API路由
app.use('/api', apiRoutes);

// 集成管理后台路由
app.use('/admin', adminRoutes);

// API路由 - 获取随机名言
app.get('/api/quote', async (req, res) => {
    try {
        const quote = await getRandomQuote();
        res.json({ quote });
    } catch (error) {
        res.status(500).json({ error: '获取名言失败' });
    }
});

// 404处理
app.use((req, res, next) => {
    res.status(404).render('error', {
        statusCode: 404,
        message: '页面不存在'
    });
});

// 错误处理中间件
app.use(errorHandler);

// 启动服务器
async function startServer() {
    try {
        // 初始化数据库
        await initDatabase();
        console.log('Database initialized');
        
        // 创建默认背景图片目录并添加示例图片（如果不存在）
        const imageDir = path.join(__dirname, 'public', 'images');
        try {
            await fs.mkdir(imageDir, { recursive: true });
            // 这里可以添加示例图片，但由于我们无法直接创建二进制文件，会提示用户手动添加
        } catch (err) {
            console.log('Image directory already exists');
        }
        
        // 启动服务器
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`Visit http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

// 启动服务器
startServer();