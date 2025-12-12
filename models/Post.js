const { getDb } = require('../db/database');

class Post {
    static getAll(params = {}) {
        // 设置默认值
        const page = params.page || 1;
        const pageSize = params.pageSize || 10;
        const category_id = params.category_id || null;
        const status = params.status || null;
        const search = params.search || null;
        const search_by = params.search_by || 'title';
        const sort_by = params.sort_by || 'created_at';
        const sort_order = params.sort_order || 'desc';
        
        return new Promise((resolve, reject) => {
            const db = getDb();
            
            // 基础查询，使用posts作为主表
            let query = `
                SELECT 
                    p.id,
                    p.title,
                    c.name as category_name,
                    p.category_id,
                    p.created_at,
                    p.view_count,
                    p.status,
                    p.content,
                    p.excerpt,
                    p.image
                FROM posts p
                LEFT JOIN categories c ON p.category_id = c.id
            `;
            
            let countQuery = `
                SELECT COUNT(*) as count
                FROM posts p
                LEFT JOIN categories c ON p.category_id = c.id
            `;
            
            let params = [];
            let countParams = [];
            let hasCondition = false;

            // 添加分类筛选条件
            if (category_id) {
                query += ` WHERE p.category_id = ?`;
                countQuery += ` WHERE p.category_id = ?`;
                params.push(category_id);
                countParams.push(category_id);
                hasCondition = true;
            }
            
            // 添加状态筛选条件
            if (status) {
                query += `${hasCondition ? ' AND' : ' WHERE'} p.status = ?`;
                countQuery += `${hasCondition ? ' AND' : ' WHERE'} p.status = ?`;
                params.push(status);
                countParams.push(status);
                hasCondition = true;
            }
            
            // 添加搜索功能
            if (search) {
                if (search_by === 'title') {
                    query += `${hasCondition ? ' AND' : ' WHERE'} p.title LIKE ?`;
                    countQuery += `${hasCondition ? ' AND' : ' WHERE'} p.title LIKE ?`;
                    params.push(`%${search}%`);
                    countParams.push(`%${search}%`);
                } else if (search_by === 'category') {
                    query += `${hasCondition ? ' AND' : ' WHERE'} c.name LIKE ?`;
                    countQuery += `${hasCondition ? ' AND' : ' WHERE'} c.name LIKE ?`;
                    params.push(`%${search}%`);
                    countParams.push(`%${search}%`);
                } else {
                    // 默认搜索标题和分类
                    query += `${hasCondition ? ' AND' : ' WHERE'} (p.title LIKE ? OR c.name LIKE ?)`;
                    countQuery += `${hasCondition ? ' AND' : ' WHERE'} (p.title LIKE ? OR c.name LIKE ?)`;
                    params.push(`%${search}%`, `%${search}%`);
                    countParams.push(`%${search}%`, `%${search}%`);
                }
                hasCondition = true;
            }

            // 排序逻辑
            let orderField = 'p.created_at'; // 默认按文章创建时间
            
            if (sort_by === 'created_at') {
                orderField = 'p.created_at';
            } else if (sort_by === 'view_count') {
                orderField = 'p.view_count';
            } else if (sort_by === 'title') {
                orderField = 'p.title';
            } else if (sort_by === 'category') {
                orderField = 'c.name';
            }
            
            query += ` ORDER BY ${orderField} ${sort_order.toUpperCase()}`;

            // 分页逻辑
            const offset = (page - 1) * pageSize;
            query += ' LIMIT ? OFFSET ?';
            params.push(pageSize, offset);

            // 先获取总数
            db.get(countQuery, countParams, (countErr, countResult) => {
                if (countErr) {
                    return reject(countErr);
                }
                
                const totalItems = countResult.count || 0;
                
                // 再获取文章列表
                db.all(query, params, (err, rows) => {
                    if (err) {
                        return reject(err);
                    }
                    
                    resolve({
                        posts: rows,
                        page: parseInt(page),
                        pageSize: parseInt(pageSize),
                        total: totalItems,
                        totalPages: Math.ceil(totalItems / pageSize)
                    });
                });
            });
        });
    }
    
    static getAllByCategory(categoryId, offset = 0, limit = null) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            let query = `
                SELECT p.id, p.title, p.content, p.excerpt, p.image, p.category_id, p.created_at, p.view_count, p.status, c.name as category_name 
                FROM posts p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE p.category_id = ?
                ORDER BY p.created_at DESC
            `;
            let params = [categoryId];

            if (limit !== null) {
                query += ' LIMIT ? OFFSET ?';
                params.push(limit, offset);
            }

            db.all(query, params, (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve(rows);
            });
        });
    }

    static getById(id) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.get(
                `
                    SELECT p.*, c.name as category_name 
                    FROM posts p
                    LEFT JOIN categories c ON p.category_id = c.id
                    WHERE p.id = ?
                `,
                [id],
                async (err, row) => {
                    if (err) {
                        return reject(err);
                    }

                    if (!row) {
                        return resolve(null);
                    }

                    // 获取关键词
                    try {
                        const keywords = await Post.getKeywordsByPostId(id);
                        row.keywords = keywords;
                        resolve(row);
                    } catch (error) {
                        reject(error);
                    }
                }
            );
        });
    }

    static getKeywordsByPostId(postId) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.all(
                `
                    SELECT k.name 
                    FROM keywords k
                    JOIN post_keywords pk ON k.id = pk.keyword_id
                    WHERE pk.post_id = ?
                `,
                [postId],
                (err, rows) => {
                    if (err) {
                        return reject(err);
                    }
                    resolve(rows.map(row => row.name));
                }
            );
        });
    }

    static search(keyword, page = 1, pageSize = 10) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            const searchTerm = `%${keyword}%`;
            const offset = (page - 1) * pageSize;

            // 搜索文章标题、内容或关键词
            let query = `
                SELECT DISTINCT p.id, p.title, p.content, p.excerpt, p.image, p.category_id, p.created_at, p.view_count, p.status, c.name as category_name 
                FROM posts p
                LEFT JOIN categories c ON p.category_id = c.id
                LEFT JOIN post_keywords pk ON p.id = pk.post_id
                LEFT JOIN keywords k ON pk.keyword_id = k.id
                WHERE p.title LIKE ? OR p.content LIKE ? OR k.name LIKE ?
                ORDER BY p.created_at DESC
                LIMIT ? OFFSET ?
            `;

            let countQuery = `
                SELECT COUNT(DISTINCT p.id) as count 
                FROM posts p
                LEFT JOIN post_keywords pk ON p.id = pk.post_id
                LEFT JOIN keywords k ON pk.keyword_id = k.id
                WHERE p.title LIKE ? OR p.content LIKE ? OR k.name LIKE ?
            `;

            let params = [searchTerm, searchTerm, searchTerm, pageSize, offset];
            let countParams = [searchTerm, searchTerm, searchTerm];

            // 先获取总数
            db.get(countQuery, countParams, async (countErr, countResult) => {
                if (countErr) {
                    return reject(countErr);
                }
                
                const totalItems = countResult.count || 0;
                
                // 再获取文章列表
                db.all(query, params, async (err, rows) => {
                    if (err) {
                        return reject(err);
                    }

                    // 获取每篇文章的关键词
                    const postsWithKeywords = await Promise.all(
                        rows.map(async (row) => {
                            try {
                                const keywords = await Post.getKeywordsByPostId(row.id);
                                return { ...row, keywords };
                            } catch (e) {
                                return row;
                            }
                        })
                    );

                    resolve({
                        posts: postsWithKeywords,
                        page: parseInt(page),
                        pageSize: parseInt(pageSize),
                        total: totalItems,
                        totalPages: Math.ceil(totalItems / pageSize)
                    });
                });
            });
        });
    }

    // 增加浏览量，简化实现避免事务中的连接问题
    static async incrementViewCount(id) {
        try {
            // 直接使用数据库连接进行更新，避免事务复杂性
            const db = getDb();
            if (!db || typeof db.run !== 'function') {
                throw new Error('Database connection is not available');
            }
            
            await new Promise((resolve, reject) => {
                const query = 'UPDATE posts SET view_count = COALESCE(view_count, 0) + 1 WHERE id = ?';
                db.run(query, [id], function(err) {
                    if (err) return reject(err);
                    if (this.changes === 0) {
                        return reject(new Error(`Post with id ${id} not found`));
                    }
                    resolve();
                });
            });
            
            return true;
        } catch (error) {
            console.error('Failed to increment view count for post', id + ':', error);
            // 不抛出错误，避免影响用户体验
            return false;
        }
    }

    // 创建访问日志，确保数据完整性
    static async createVisitLog(postId, ipAddress, userAgent) {
        const db = getDb();
        
        // 限制数据长度，防止过长的数据导致错误
        const limitedIp = (ipAddress || '').substring(0, 45); // IPv6 最大长度
        const limitedUserAgent = (userAgent || '').substring(0, 500);
        
        const query = `
            INSERT INTO visit_logs (post_id, ip_address, user_agent, created_at)
            VALUES (?, ?, ?, datetime('now'))
        `;
        
        try {
            const result = await new Promise((resolve, reject) => {
                db.run(query, [postId, limitedIp, limitedUserAgent], function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID, changes: this.changes });
                });
            });
            
            return result;
        } catch (error) {
            console.error('Error creating visit log:', error);
            // 访问日志记录失败不应该阻止用户访问
            // 只记录错误，不抛出异常
            return null;
        }
    }

    // 创建文章
    static create({ title, content, category_id, status = 'published', excerpt = '', image = '', keywords = [] }) {
        return new Promise(async (resolve, reject) => {
            const db = getDb();
            const query = `
                INSERT INTO posts (title, content, excerpt, image, category_id, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
            `;
            
            try {
                // 插入文章
                const postId = await new Promise((resolve, reject) => {
                    db.run(query, [title, content, excerpt, image, category_id, status], function(err) {
                        if (err) {
                            return reject(err);
                        }
                        resolve(this.lastID);
                    });
                });
                
                // 如果有关键词，添加关联
                if (keywords && keywords.length > 0) {
                    await Post.addKeywords(postId, keywords);
                }
                
                resolve(postId);
            } catch (error) {
                reject(error);
            }
        });
    }

    // 更新文章
    static update(id, { title, content, category_id, status = null, excerpt = null, image = null, keywords = null }) {
        return new Promise(async (resolve, reject) => {
            const db = getDb();
            
            try {
                // 构建动态更新查询
                const updateFields = ['title = ?', 'content = ?', 'category_id = ?'];
                const params = [title, content, category_id];
                
                // 添加可选字段
                if (status !== null) {
                    updateFields.push('status = ?');
                    params.push(status);
                }
                if (excerpt !== null) {
                    updateFields.push('excerpt = ?');
                    params.push(excerpt);
                }
                if (image !== null) {
                    updateFields.push('image = ?');
                    params.push(image);
                }
                
                // 添加updated_at字段
                updateFields.push('updated_at = datetime(\'now\')');
                params.push(id);
                
                const query = `
                    UPDATE posts 
                    SET ${updateFields.join(', ')}
                    WHERE id = ?
                `;
                
                // 执行更新
                await new Promise((resolve, reject) => {
                    db.run(query, params, function(err) {
                        if (err) {
                            return reject(err);
                        }
                        if (this.changes === 0) {
                            return reject(new Error('文章不存在'));
                        }
                        resolve();
                    });
                });
                
                // 如果提供了关键词参数，更新关键词关联
                if (keywords !== null) {
                    // 先删除原有关联
                    await Post.removeAllKeywords(id);
                    // 再添加新关联
                    if (keywords.length > 0) {
                        await Post.addKeywords(id, keywords);
                    }
                }
                
                resolve();
            } catch (error) {
                reject(error);
            }
        });
    }

    // 删除文章
    static delete(id) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            
            // 使用事务确保数据完整性
            db.run('BEGIN TRANSACTION', function(err) {
                if (err) {
                    return reject(err);
                }
                
                // 删除文章与关键词的关联
                db.run('DELETE FROM post_keywords WHERE post_id = ?', [id], function(err) {
                    if (err) {
                        db.run('ROLLBACK');
                        return reject(err);
                    }
                    
                    // 删除访问日志
                    db.run('DELETE FROM visit_logs WHERE post_id = ?', [id], function(err) {
                        if (err) {
                            db.run('ROLLBACK');
                            return reject(err);
                        }
                        
                        // 删除文章
                        db.run('DELETE FROM posts WHERE id = ?', [id], function(err) {
                            if (err) {
                                db.run('ROLLBACK');
                                return reject(err);
                            }
                            
                            if (this.changes === 0) {
                                db.run('ROLLBACK');
                                return reject(new Error('文章不存在'));
                            }
                            
                            db.run('COMMIT', function(err) {
                                if (err) {
                                    return reject(err);
                                }
                                resolve();
                            });
                        });
                    });
                });
            });
        });
    }

    // 为文章添加关键词
    static addKeywords(postId, keywords) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            
            // 清理和去重关键词列表
            const cleanedKeywords = Array.from(
                new Set(
                    keywords
                        .filter(k => k && typeof k === 'string' && k.trim() !== '')
                        .map(k => k.trim())
                )
            );
            
            if (cleanedKeywords.length === 0) {
                return resolve();
            }
            
            // 使用事务提高性能和确保数据一致性
            db.run('BEGIN TRANSACTION', (transactionErr) => {
                if (transactionErr) {
                    return reject(transactionErr);
                }
                
                // 处理每个关键词
                const processKeyword = async (keywordName, index) => {
                    try {
                        // 获取或创建关键词
                        const keywordId = await new Promise((resolve, reject) => {
                            db.get('SELECT id FROM keywords WHERE name = ?', [keywordName], (err, row) => {
                                if (err) {
                                    return reject(err);
                                }
                                
                                if (row) {
                                    return resolve(row.id);
                                }
                                
                                // 创建新关键词
                                db.run('INSERT INTO keywords (name) VALUES (?)', [keywordName], function(err) {
                                    if (err) {
                                        return reject(err);
                                    }
                                    resolve(this.lastID);
                                });
                            });
                        });
                        
                        // 创建文章与关键词的关联
                        await new Promise((resolve, reject) => {
                            db.run(
                                'INSERT OR IGNORE INTO post_keywords (post_id, keyword_id) VALUES (?, ?)',
                                [postId, keywordId],
                                (err) => {
                                    if (err) return reject(err);
                                    resolve();
                                }
                            );
                        });
                        
                        // 处理下一个关键词或完成
                        if (index === cleanedKeywords.length - 1) {
                            db.run('COMMIT', (commitErr) => {
                                if (commitErr) {
                                    db.run('ROLLBACK');
                                    return reject(commitErr);
                                }
                                resolve();
                            });
                        } else {
                            processKeyword(cleanedKeywords[index + 1], index + 1);
                        }
                    } catch (error) {
                        db.run('ROLLBACK');
                        reject(error);
                    }
                };
                
                // 开始处理第一个关键词
                processKeyword(cleanedKeywords[0], 0);
            });
        });
    }

    // 移除文章的所有关键词关联
    static removeAllKeywords(postId) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.run('DELETE FROM post_keywords WHERE post_id = ?', [postId], (err) => {
                if (err) {
                    return reject(err);
                }
                resolve();
            });
        });
    }

    // 获取访问日志
    // 获取文章总数
    static getTotalCount(categoryId = null, search = null, status = null) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            let query = 'SELECT COUNT(*) as count FROM posts';
            let params = [];
            let hasWhere = false;
            
            if (categoryId) {
                query += ' WHERE category_id = ?';
                params.push(categoryId);
                hasWhere = true;
            }
            
            if (status) {
                query += hasWhere ? ' AND status = ?' : ' WHERE status = ?';
                params.push(status);
                hasWhere = true;
            }
            
            if (search) {
                const searchTerm = `%${search}%`;
                if (categoryId || status) {
                    query += ' AND (title LIKE ? OR content LIKE ?)';
                    params.push(searchTerm, searchTerm);
                } else {
                    query = 'SELECT COUNT(*) as count FROM posts WHERE title LIKE ? OR content LIKE ?';
                    params = [searchTerm, searchTerm];
                }
            }
            
            db.get(query, params, (err, row) => {
                if (err) {
                    return reject(err);
                }
                resolve(row.count || 0);
            });
        });
    }
    
    // 获取访问日志
    static getVisitLogs(postId = null, page = 1, pageSize = 20) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            const offset = (page - 1) * pageSize;
            
            let query = `
                SELECT vl.*, p.title as post_title 
                FROM visit_logs vl
                LEFT JOIN posts p ON vl.post_id = p.id
            `;
            let countQuery = 'SELECT COUNT(*) as count FROM visit_logs';
            let params = [];
            let countParams = [];
            
            if (postId) {
                query += ' WHERE vl.post_id = ?';
                countQuery += ' WHERE post_id = ?';
                params.push(postId);
                countParams.push(postId);
            }
            
            query += ' ORDER BY vl.created_at DESC LIMIT ? OFFSET ?';
            params.push(pageSize, offset);
            
            // 先获取总数
            db.get(countQuery, countParams, (countErr, countResult) => {
                if (countErr) {
                    return reject(countErr);
                }
                
                const totalItems = countResult.count || 0;
                
                // 再获取日志列表
                db.all(query, params, (err, rows) => {
                    if (err) {
                        return reject(err);
                    }
                    
                    resolve({
                        logs: rows,
                        page: parseInt(page),
                        pageSize: parseInt(pageSize),
                        total: totalItems,
                        totalPages: Math.ceil(totalItems / pageSize)
                    });
                });
            });
        });
    }
    
    // 获取访问统计数据
    static getVisitStats() {
        return new Promise((resolve, reject) => {
            const db = getDb();
            const today = new Date().toISOString().split('T')[0];
            
            // 获取总访问量
            db.get('SELECT COUNT(*) as total FROM visit_logs', (err1, totalResult) => {
                if (err1) return reject(err1);
                
                // 获取今日访问量
                db.get(
                    "SELECT COUNT(*) as today FROM visit_logs WHERE date(created_at) = ?",
                    [today],
                    (err2, todayResult) => {
                        if (err2) return reject(err2);
                        
                        // 获取独立IP数
                        db.get('SELECT COUNT(DISTINCT ip_address) as unique_ips FROM visit_logs', (err3, ipResult) => {
                            if (err3) return reject(err3);
                            
                            // 计算平均访问时长（简化版，假设平均3分钟）
                            const avgDuration = 3;
                            
                            resolve({
                                total: totalResult.total || 0,
                                today: todayResult.today || 0,
                                uniqueIps: ipResult.unique_ips || 0,
                                avgDuration: avgDuration
                            });
                        });
                    }
                );
            });
        });
    }
    
    // 获取访问趋势数据
    static getVisitTrend(days = 7) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            
            // 获取最近N天的日期数组
            const dates = [];
            for (let i = days - 1; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                dates.push(date.toISOString().split('T')[0]);
            }
            
            // 查询每天的访问量
            const query = `
                SELECT date(created_at) as date, COUNT(*) as count 
                FROM visit_logs 
                WHERE date(created_at) >= ? 
                GROUP BY date(created_at)
            `;
            
            db.all(query, [dates[0]], (err, rows) => {
                if (err) return reject(err);
                
                // 将结果转换为对象，方便查找
                const visitMap = {};
                rows.forEach(row => {
                    visitMap[row.date] = row.count;
                });
                
                // 为每个日期创建数据点
                const trend = dates.map(date => ({
                    date,
                    count: visitMap[date] || 0
                }));
                
                resolve(trend);
            });
        });
    }
    
    // 获取热门文章
    static getPopularPosts(limit = 5) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            
            db.all(
                `SELECT p.*, COUNT(vl.id) as visit_count 
                FROM posts p
                LEFT JOIN visit_logs vl ON p.id = vl.post_id
                GROUP BY p.id 
                ORDER BY visit_count DESC 
                LIMIT ?`,
                [limit],
                (err, rows) => {
                    if (err) return reject(err);
                    resolve(rows);
                }
            );
        });
    }
}

module.exports = { Post };