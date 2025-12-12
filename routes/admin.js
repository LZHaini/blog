const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { API_KEY, generateApiAuth } = require('../middlewares/auth');

// 导入模型
const { Post } = require('../models/Post');
const { Category } = require('../models/Category');
const { Keyword } = require('../models/Keyword');
const Log = require('../models/Log');

// 管理后台登录凭证（实际应用中应该从数据库或环境变量读取）
const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = '2WS##20#1020#25##X4581#'; // 实际应用中应该存储加密后的密码

// express-session已经处理了会话管理，不需要自定义会话系统

// 管理后台认证中间件
const adminAuth = (req, res, next) => {
    // 使用express-session而不是自定义的cookie处理
    if (!req.session || !req.session.isLoggedIn || !req.session.username) {
        return res.redirect('/admin/login');
    }
    next();
};

// 登录页面
router.get('/login', (req, res) => {
    res.render('admin/login', { error: null });
});

// 登录处理
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        // 使用express-session设置登录状态
        req.session.isLoggedIn = true;
        req.session.username = username;
        
        res.redirect('/admin');
    } else {
        res.render('admin/login', { error: '用户名或密码错误' });
    }
});

// 登出
router.get('/logout', (req, res) => {
    // 使用express-session的destroy方法销毁会话
    req.session.destroy(err => {
        if (err) {
            console.error('销毁会话失败:', err);
        }
        res.redirect('/admin/login');
    });
});

// 管理后台首页
router.get('/', adminAuth, async (req, res) => {
    try {
        // 生成API认证参数
        const apiAuth = generateApiAuth();
        
        // 在服务器端加载分类数据
        const categories = await Category.getAll();
        
        res.render('admin/index', {
            username: req.session.username,
            apiAuth,
            categories: categories || []
        });
    } catch (error) {
        console.error('管理后台首页错误:', error);
        res.render('admin/index', { 
            username: req.session.username,
            apiAuth: generateApiAuth(),
            categories: [],
            error: '加载数据失败'
        });
    }
});

// 文章管理页面
router.get('/posts', adminAuth, (req, res) => {
    try {
        const apiAuth = generateApiAuth();
        
        // 在服务器端获取文章数据，确保即使JS禁用也能显示内容
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        
        // 先获取分类
        Category.getAll().then(categories => {
            // 再获取文章
            Post.getAll({
                page: page,
                pageSize: limit,
                category_id: req.query.category_id,
                search: req.query.search
            }).then(postsData => {
                res.render('admin/posts', {
                    username: req.session.username,
                    apiAuth,
                    categories: categories || [],
                    posts: postsData.posts || [],
                    total: postsData.total || 0,
                    currentPage: page,
                    pageSize: limit,
                    success: true,
                    message: ''
                });
            }).catch(error => {
                console.error('文章数据获取失败:', error);
                res.render('admin/posts', { 
                    username: req.session.username,
                    apiAuth,
                    categories: categories || [],
                    posts: [],
                    total: 0,
                    currentPage: 1,
                    pageSize: 10,
                    success: false,
                    message: '加载文章数据失败，请重试'
                });
            });
        }).catch(error => {
            console.error('分类数据获取失败:', error);
            res.render('admin/posts', { 
                username: req.session.username,
                apiAuth,
                categories: [],
                posts: [],
                total: 0,
                currentPage: 1,
                pageSize: 10,
                success: false,
                message: '加载分类数据失败，请重试'
            });
        });
    } catch (error) {
        console.error('文章管理页面错误:', error);
        res.render('admin/posts', { 
            username: req.session.username,
            apiAuth: generateApiAuth(),
            categories: [],
            posts: [],
            total: 0,
            currentPage: 1,
            pageSize: 10,
            success: false,
            message: '加载文章管理页面失败，请重试'
        });
    }
});

// 分类管理页面
router.get('/categories', adminAuth, async (req, res) => {
    try {
        const apiAuth = generateApiAuth();
        
        // 在服务器端加载分类数据
        const categories = await Category.getAll();
        
        res.render('admin/categories', {
            username: req.session.username,
            apiAuth,
            categories: categories || [], // 确保categories总是数组
            success: true,
            message: ''
        });
    } catch (error) {
        console.error('分类管理页面错误:', error);
        res.render('admin/categories', { 
            username: req.session.username,
            apiAuth: generateApiAuth(),
            categories: [],
            success: false,
            message: '加载分类失败，请重试'
        });
    }
});

// 关键词管理页面
router.get('/keywords', adminAuth, async (req, res) => {
    try {
        const apiAuth = generateApiAuth();
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        
        // 在服务器端加载关键词数据
        const keywords = await Keyword.getAll(limit, (page - 1) * limit) || [];
        const total = await Keyword.getTotalCount() || 0;
        
        res.render('admin/keywords', {
            username: req.session.username,
            apiAuth: apiAuth,
            keywords: keywords,
            total: total,
            currentPage: page,
            pageSize: limit,
            success: true,
            message: ''
        });
    } catch (error) {
        console.error('关键词管理页面错误:', error);
        res.render('admin/keywords', { 
            username: req.session.username,
            apiAuth: generateApiAuth(),
            keywords: [],
            total: 0,
            currentPage: 1,
            pageSize: 20,
            success: false,
            message: '加载关键词管理页面失败，请重试'
        });
    }
});

// 访问日志页面
router.get('/logs', adminAuth, async (req, res) => {
    try {
        const apiAuth = generateApiAuth();
        
        // 获取所有文章用于筛选
        const postsResult = await Post.getAll();
        const posts = postsResult.posts || [];
        
        // 初始化数据变量
        let stats = { totalVisits: 0, todayVisits: 0, uniqueIPs: 0, avgDuration: 0 };
        let logs = [];
        let total = 0;
        let trend = [];
        
        try {
            // 获取统计数据
            stats = await Post.getVisitStats() || { totalVisits: 0, todayVisits: 0, uniqueIPs: 0, avgDuration: 0 };
            
            // 获取最近的访问日志
            const logsData = await Log.getRecentLogs(1, 20);
            logs = logsData.logs || [];
            total = logsData.total || 0;
            

            
            // 已移除热门文章数据获取
        } catch (err) {
            console.error('获取初始数据失败:', err);
            // 继续执行，即使初始数据获取失败
        }
        
        res.render('admin/logs', {
            username: req.session.username,
            apiAuth,
            posts,
            stats,
            logs,
            total,
            // 已移除热门文章相关参数
            success: true,
            message: ''
        });
    } catch (error) {
        console.error('访问日志页面错误:', error);
        res.render('admin/logs', { 
            username: req.session.username,
            apiAuth: generateApiAuth(),
            posts: [],
            stats: { totalVisits: 0, todayVisits: 0, uniqueIPs: 0, avgDuration: 0 },
            logs: [],
            total: 0,
            // 已移除热门文章相关参数
            success: false,
            message: '加载访问日志页面失败，请重试'
        });
    }
});

module.exports = router;