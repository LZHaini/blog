const express = require('express');
const router = express.Router();
const { apiAuth } = require('../middlewares/auth');
const { getDb } = require('../db/database');

// 导入模型
const { Post } = require('../models/Post');
const { Category } = require('../models/Category');
const { Keyword } = require('../models/Keyword');

// 应用API认证中间件
router.use(apiAuth);

/**
 * 文章相关API
 */
// 获取所有文章
router.get('/posts', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const category_id = req.query.category_id || null;
        const search = req.query.search || null;
        const status = req.query.status || null;
        
        // 获取文章列表，使用对象参数格式
        const result = await Post.getAll({
            page: page,
            pageSize: limit,
            category_id: category_id,
            status: status,
            search: search,
            search_by: req.query.search_by || 'title',
            sort_by: req.query.sort_by || 'created_at',
            sort_order: req.query.sort_order || 'desc'
        });
        
        // 直接使用result中的总数
        const total = result.total || 0;
        
        res.json({
            success: true,
            data: result.posts || [],
            total: total,
            page: page,
            pageSize: limit,
            totalPages: Math.ceil(total / limit)
        });
    } catch (error) {
        console.error('API - 获取文章失败:', error);
        res.status(500).json({
            success: false,
            message: '获取文章失败',
            error: error.message
        });
    }
});

// 获取单个文章
router.get('/posts/:id', async (req, res) => {
    try {
        const post = await Post.getById(req.params.id);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: '文章不存在'
            });
        }
        res.json({
            success: true,
            data: post
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '获取文章失败',
            error: error.message
        });
    }
});

// 创建文章
router.post('/posts', async (req, res) => {
    try {
        const { title, content, category_id, status = 'published', excerpt = '', image = '', keywords = [] } = req.body;
        
        // 验证必要字段
        if (!title || !content || !category_id) {
            return res.status(400).json({
                success: false,
                message: '标题、内容和分类是必填字段'
            });
        }
        
        // 创建文章，传递keywords参数
        const postId = await Post.create({
            title,
            content,
            category_id,
            status,
            excerpt,
            image,
            keywords
        });
        
        res.status(201).json({
            success: true,
            message: '文章创建成功',
            data: { id: postId }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '创建文章失败',
            error: error.message
        });
    }
});

// 更新文章
router.put('/posts/:id', async (req, res) => {
    try {
        const { title, content, category_id, status, excerpt, image, keywords } = req.body;
        
        // 验证文章是否存在
        const existingPost = await Post.getById(req.params.id);
        if (!existingPost) {
            return res.status(404).json({
                success: false,
                message: '文章不存在'
            });
        }
        
        // 更新文章，传递keywords参数
        await Post.update(req.params.id, {
            title,
            content,
            category_id,
            status,
            excerpt,
            image,
            keywords
        });
        
        // 关键字关联已在Post.update方法中处理
        
        res.json({
            success: true,
            message: '文章更新成功'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '更新文章失败',
            error: error.message
        });
    }
});

// 删除文章
router.delete('/posts/:id', async (req, res) => {
    try {
        // 验证文章是否存在
        const existingPost = await Post.getById(req.params.id);
        if (!existingPost) {
            return res.status(404).json({
                success: false,
                message: '文章不存在'
            });
        }
        
        // 删除文章（会级联删除相关的关键字关联和访问日志）
        await Post.delete(req.params.id);
        
        res.json({
            success: true,
            message: '文章删除成功'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '删除文章失败',
            error: error.message
        });
    }
});

// 获取文章的关键字
router.get('/posts/:id/keywords', async (req, res) => {
    try {
        // 验证文章是否存在
        const existingPost = await Post.getById(req.params.id);
        if (!existingPost) {
            return res.status(404).json({
                success: false,
                message: '文章不存在'
            });
        }
        
        // 获取文章的关键字
        const keywords = await Keyword.getByPostId(req.params.id);
        
        res.json({
            success: true,
            data: keywords
        });
    } catch (error) {
        console.error('API - 获取文章关键字失败:', error);
        res.status(500).json({
            success: false,
            message: '获取文章关键字失败',
            error: error.message
        });
    }
});

// 设置文章的关键字关联
router.post('/posts/:id/keywords', async (req, res) => {
    try {
        console.log('接收到关键词保存请求:', JSON.stringify(req.body));
        console.log('请求头:', JSON.stringify(req.headers));
        
        const postId = req.params.id;
        console.log('文章ID:', postId);
        
        // 验证文章ID是否有效
        if (!postId || !/^\d+$/.test(postId)) {
            console.error('无效的文章ID:', postId);
            return res.status(400).json({
                success: false,
                message: '无效的文章ID'
            });
        }
        
        // 验证文章是否存在
        const existingPost = await Post.getById(postId);
        console.log('文章存在检查:', !!existingPost);
        if (!existingPost) {
            return res.status(404).json({
                success: false,
                message: '文章不存在'
            });
        }
        
        // 获取请求中的关键字数据
        let { keywords = [], keyword_ids = [] } = req.body || {};
        
        console.log('处理前的关键词数据 - keywords:', keywords, 'keyword_ids:', keyword_ids);
        
        // 确保keywords是数组
        if (!Array.isArray(keywords)) {
            console.warn('keywords不是数组，转换为空数组');
            keywords = [];
        }
        
        // 首先清除所有现有关联
        console.log(`清除文章ID ${postId} 的所有关键词关联`);
        await Keyword.removeAllFromPost(postId);
        
        // 处理关键字名称数组（支持直接输入的关键词）
        if (keywords.length > 0) {
            // 清理关键词列表
            const cleanedKeywords = keywords
                .filter(k => k && typeof k === 'string' && k.trim())
                .map(k => k.trim())
                .filter((value, index, self) => self.indexOf(value) === index); // 去重
            
            console.log('清理后的关键词列表:', cleanedKeywords);
            
            // 添加所有关键词关联
            for (const keywordName of cleanedKeywords) {
                console.log(`处理关键词: ${keywordName}`);
                
                try {
                    // 获取或创建关键词
                    let keywordId = await Keyword.getByName(keywordName);
                    
                    if (!keywordId) {
                        console.log(`关键词 ${keywordName} 不存在，创建新关键词`);
                        keywordId = await Keyword.create({ name: keywordName });
                    }
                    
                    if (keywordId) {
                        console.log(`创建文章 ${postId} 与关键词 ${keywordId} 的关联`);
                        // 创建关联
                        await Keyword.addToPost(postId, keywordId);
                        console.log(`关联创建成功: 文章 ${postId} -> 关键词 ${keywordId}`);
                    }
                } catch (err) {
                    console.error(`处理关键词 ${keywordName} 时出错:`, err);
                }
            }
        }
        
        // 同时支持旧的keyword_ids方式（向后兼容）
        if (Array.isArray(keyword_ids) && keyword_ids.length > 0) {
            for (const keywordId of keyword_ids) {
                if (keywordId && /^\d+$/.test(keywordId)) {
                    await Keyword.addToPost(postId, keywordId);
                }
            }
        }
        
        // 返回更新后的关键词列表
        const updatedKeywords = await Keyword.getByPostId(postId);
        console.log(`文章 ${postId} 更新后的关键词:`, updatedKeywords);
        
        res.json({
            success: true,
            message: '关键字关联设置成功',
            data: updatedKeywords,
            debug: {
                originalKeywords: keywords,
                cleanedCount: keywords.filter(k => k && typeof k === 'string' && k.trim()).length
            }
        });
    } catch (error) {
        console.error('API - 设置文章关键字失败:', error);
        res.status(500).json({
            success: false,
            message: '设置文章关键字失败',
            error: error.message
        });
    }
});

// 移除文章的所有关键字关联
router.delete('/posts/:id/keywords', async (req, res) => {
    try {
        const postId = req.params.id;
        
        // 验证文章是否存在
        const existingPost = await Post.getById(postId);
        if (!existingPost) {
            return res.status(404).json({
                success: false,
                message: '文章不存在'
            });
        }
        
        // 移除所有关联
        await Keyword.removeAllFromPost(postId);
        
        res.json({
            success: true,
            message: '文章关键字关联已清除'
        });
    } catch (error) {
        console.error('API - 清除文章关键字失败:', error);
        res.status(500).json({
            success: false,
            message: '清除文章关键字失败',
            error: error.message
        });
    }
});

/**
 * 分类相关API
 */
// 获取所有分类
router.get('/categories', async (req, res) => {
    try {
        const categories = await Category.getAll();
        
        // 为每个分类计算文章数量
        const categoriesWithPostCount = await Promise.all(
            categories.map(async (category) => {
                try {
                    const postsResult = await Post.getAllByCategory(category.id);
                    return {
                        ...category,
                        postCount: postsResult.length || 0
                    };
                } catch (err) {
                    console.error(`计算分类 ${category.name} 的文章数失败:`, err);
                    return {
                        ...category,
                        postCount: 0
                    };
                }
            })
        );
        
        res.json({
            success: true,
            data: categoriesWithPostCount
        });
    } catch (error) {
        console.error('API - 获取分类失败:', error);
        res.status(500).json({
            success: false,
            message: '获取分类失败',
            error: error.message
        });
    }
});

// 获取单个分类
router.get('/categories/:id', async (req, res) => {
    try {
        const category = await Category.getById(req.params.id);
        if (!category) {
            return res.status(404).json({
                success: false,
                message: '分类不存在'
            });
        }
        res.json({
            success: true,
            data: category
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '获取分类失败',
            error: error.message
        });
    }
});

// 创建分类
router.post('/categories', async (req, res) => {
    try {
        const { name } = req.body;
        
        if (!name) {
            return res.status(400).json({
                success: false,
                message: '分类名称是必填字段'
            });
        }
        
        const categoryId = await Category.create({ name });
        
        res.status(201).json({
            success: true,
            message: '分类创建成功',
            data: { id: categoryId }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '创建分类失败',
            error: error.message
        });
    }
});

// 更新分类
router.put('/categories/:id', async (req, res) => {
    try {
        const { name } = req.body;
        
        if (!name) {
            return res.status(400).json({
                success: false,
                message: '分类名称是必填字段'
            });
        }
        
        // 验证分类是否存在
        const existingCategory = await Category.getById(req.params.id);
        if (!existingCategory) {
            return res.status(404).json({
                success: false,
                message: '分类不存在'
            });
        }
        
        await Category.update(req.params.id, { name });
        
        res.json({
            success: true,
            message: '分类更新成功'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '更新分类失败',
            error: error.message
        });
    }
});

// 删除分类
router.delete('/categories/:id', async (req, res) => {
    try {
        // 验证分类是否存在
        const existingCategory = await Category.getById(req.params.id);
        if (!existingCategory) {
            return res.status(404).json({
                success: false,
                message: '分类不存在'
            });
        }
        
        // 检查是否有文章使用该分类
        const posts = await Post.getAllByCategory(req.params.id);
        if (posts.length > 0) {
            return res.status(400).json({
                success: false,
                message: '该分类下还有文章，无法删除'
            });
        }
        
        await Category.delete(req.params.id);
        
        res.json({
            success: true,
            message: '分类删除成功'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '删除分类失败',
            error: error.message
        });
    }
});

/**
 * 关键字相关API
 */
// 获取所有关键字
router.get('/keywords', async (req, res) => {
    try {
        const keywords = await Keyword.getAll();
        
        // 为每个关键词计算使用次数
        const db = getDb();
        const keywordsWithCount = await Promise.all(
            keywords.map(async (keyword) => {
                try {
                    const result = await new Promise((resolve, reject) => {
                        db.get(
                            'SELECT COUNT(*) as count FROM post_keywords WHERE keyword_id = ?',
                            [keyword.id],
                            (err, row) => {
                                if (err) return reject(err);
                                resolve(row);
                            }
                        );
                    });
                    
                    return {
                        ...keyword,
                        useCount: result.count || 0
                    };
                } catch (err) {
                    console.error(`计算关键字 ${keyword.name} 的使用次数失败:`, err);
                    return {
                        ...keyword,
                        useCount: 0
                    };
                }
            })
        );
        
        res.json({
            success: true,
            data: keywordsWithCount
        });
    } catch (error) {
        console.error('API - 获取关键字失败:', error);
        res.status(500).json({
            success: false,
            message: '获取关键字失败',
            error: error.message
        });
    }
});

// 搜索关键字
router.get('/keywords/search', async (req, res) => {
    try {
        const query = req.query.q;
        if (!query) {
            return res.json([]);
        }
        
        const keywords = await Keyword.search(query);
        res.json(keywords);
    } catch (error) {
        console.error('搜索关键字失败:', error);
        res.status(500).json({ error: '搜索关键字失败' });
    }
});

// 获取单个关键字
router.get('/keywords/:id', async (req, res) => {
    try {
        const keyword = await Keyword.getById(req.params.id);
        if (!keyword) {
            return res.status(404).json({
                success: false,
                message: '关键字不存在'
            });
        }
        
        // 计算关键字使用次数
        const db = getDb();
        const result = await new Promise((resolve, reject) => {
            db.get(
                'SELECT COUNT(*) as count FROM post_keywords WHERE keyword_id = ?',
                [keyword.id],
                (err, row) => {
                    if (err) return reject(err);
                    resolve(row);
                }
            );
        });
        
        keyword.use_count = result.count || 0;
        
        res.json({
            success: true,
            data: keyword
        });
    } catch (error) {
        console.error('API - 获取关键字详情失败:', error);
        res.status(500).json({
            success: false,
            message: '获取关键字详情失败',
            error: error.message
        });
    }
});

// 创建关键字
router.post('/keywords', async (req, res) => {
    try {
        const { name } = req.body;
        
        if (!name) {
            return res.status(400).json({
                success: false,
                message: '关键字名称是必填字段'
            });
        }
        
        const keywordId = await Keyword.create({ name });
        
        res.status(201).json({
            success: true,
            message: '关键字创建成功',
            data: { id: keywordId }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '创建关键字失败',
            error: error.message
        });
    }
});

// 数据库引用已移至文件顶部

/**
 * 统计数据相关API
 */
// 获取访问统计数据
router.get('/stats/visits', async (req, res) => {
    try {
        const stats = await Post.getVisitStats();
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('API - 获取访问统计失败:', error);
        res.status(500).json({
            success: false,
            message: '获取访问统计失败',
            error: error.message
        });
    }
});

// 获取访问趋势数据
router.get('/stats/trend', async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 7;
        const trend = await Post.getVisitTrend(days);
        res.json({
            success: true,
            data: trend
        });
    } catch (error) {
        console.error('API - 获取访问趋势失败:', error);
        res.status(500).json({
            success: false,
            message: '获取访问趋势失败',
            error: error.message
        });
    }
});

// 获取热门文章
router.get('/stats/popular', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 5;
        const popularPosts = await Post.getPopularPosts(limit);
        res.json({
            success: true,
            data: popularPosts
        });
    } catch (error) {
        console.error('API - 获取热门文章失败:', error);
        res.status(500).json({
            success: false,
            message: '获取热门文章失败',
            error: error.message
        });
    }
});

// 获取访问日志
router.get('/logs', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const postId = req.query.post_id || null;
        
        const result = await Post.getVisitLogs(postId, page, limit);
        
        res.json({
            success: true,
            data: result.logs,
            total: result.total,
            page: result.page,
            pageSize: result.pageSize,
            totalPages: result.totalPages
        });
    } catch (error) {
        console.error('API - 获取访问日志失败:', error);
        res.status(500).json({
            success: false,
            message: '获取访问日志失败',
            error: error.message
        });
    }
});

// 更新关键字
router.put('/keywords/:id', async (req, res) => {
    try {
        const { name } = req.body;
        
        if (!name) {
            return res.status(400).json({
                success: false,
                message: '关键字名称是必填字段'
            });
        }
        
        // 验证关键字是否存在
        const existingKeyword = await Keyword.getById(req.params.id);
        if (!existingKeyword) {
            return res.status(404).json({
                success: false,
                message: '关键字不存在'
            });
        }
        
        await Keyword.update(req.params.id, { name });
        
        res.json({
            success: true,
            message: '关键字更新成功'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '更新关键字失败',
            error: error.message
        });
    }
});

// 删除关键字
router.delete('/keywords/:id', async (req, res) => {
    try {
        // 验证关键字是否存在
        const existingKeyword = await Keyword.getById(req.params.id);
        if (!existingKeyword) {
            return res.status(404).json({
                success: false,
                message: '关键字不存在'
            });
        }
        
        // 删除关键字（会自动删除与文章的关联）
        await Keyword.delete(req.params.id);
        
        res.json({
            success: true,
            message: '关键字删除成功'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: '删除关键字失败',
            error: error.message
        });
    }
});

module.exports = router;