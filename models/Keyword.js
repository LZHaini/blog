const { getDb } = require('../db/database');

class Keyword {
    // 获取所有关键词（支持分页）
    static getAll(limit = 0, offset = 0) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            let sql = 'SELECT * FROM keywords ORDER BY name';
            const params = [];
            
            if (limit > 0) {
                sql += ' LIMIT ?';
                params.push(limit);
                
                if (offset > 0) {
                    sql += ' OFFSET ?';
                    params.push(offset);
                }
            }
            
            db.all(sql, params, (err, rows) => {
                if (err) {
                    return reject(err);
                }
                resolve(rows);
            });
        });
    }
    
    // 获取关键词总数
    static getTotalCount() {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.get('SELECT COUNT(*) as count FROM keywords', (err, row) => {
                if (err) return reject(err);
                resolve(row ? row.count : 0);
            });
        });
    }
    
    // 搜索关键字
    static search(query) {
        return new Promise((resolve, reject) => {
            // 输入验证
            if (!query || typeof query !== 'string' || query.trim() === '') {
                return resolve([]);
            }
            
            const db = getDb();
            // 使用参数化查询确保安全
            const searchTerm = `%${query.trim()}%`;
            
            // 查询改进：获取完整的关键词信息而非仅name字段
            db.all(
                'SELECT id, name FROM keywords WHERE name LIKE ? ORDER BY name LIMIT 10',
                [searchTerm],
                (err, rows) => {
                    if (err) {
                        console.error('关键词搜索错误:', err);
                        return reject(err);
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    static getByName(name) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.get('SELECT * FROM keywords WHERE name = ?', [name], (err, row) => {
                if (err) {
                    return reject(err);
                }
                resolve(row);
            });
        });
    }

    // 根据ID获取关键词
    static getById(id) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.get('SELECT * FROM keywords WHERE id = ?', [id], (err, row) => {
                if (err) {
                    return reject(err);
                }
                resolve(row);
            });
        });
    }

    // 创建关键词
    static create({ name }) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.run(
                'INSERT OR IGNORE INTO keywords (name) VALUES (?)',
                [name],
                function(err) {
                    if (err) {
                        return reject(err);
                    }
                    // 获取ID（无论是新创建的还是已存在的）
                    db.get('SELECT id FROM keywords WHERE name = ?', [name], (err, row) => {
                        if (err) {
                            return reject(err);
                        }
                        resolve(row.id);
                    });
                }
            );
        });
    }

    static async createOrGetMany(keywords) {
        const keywordPromises = keywords.map(keyword => this.create(keyword));
        return Promise.all(keywordPromises);
    }

    // 获取文章的所有关键词
    static getByPostId(postId) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.all(
                `
                    SELECT k.id, k.name 
                    FROM keywords k
                    JOIN post_keywords pk ON k.id = pk.keyword_id
                    WHERE pk.post_id = ?
                    ORDER BY k.name
                `,
                [postId],
                (err, rows) => {
                    if (err) {
                        return reject(err);
                    }
                    resolve(rows || []);
                }
            );
        });
    }

    // 添加关键词到文章（支持单个ID）
    static addToPost(postId, keywordId) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.run(
                'INSERT OR IGNORE INTO post_keywords (post_id, keyword_id) VALUES (?, ?)',
                [postId, keywordId],
                function(err) {
                    if (err) {
                        return reject(err);
                    }
                    resolve();
                }
            );
        });
    }
    
    // 批量添加关键词到文章（兼容旧方法）
    static addMultipleToPost(postId, keywordIds) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            const sql = 'INSERT OR IGNORE INTO post_keywords (post_id, keyword_id) VALUES (?, ?)';
            
            // 使用事务批量插入
            db.serialize(() => {
                db.run('BEGIN TRANSACTION');
                
                const stmt = db.prepare(sql);
                keywordIds.forEach(id => {
                    stmt.run(postId, id);
                });
                stmt.finalize();
                
                db.run('COMMIT', (err) => {
                    if (err) {
                        db.run('ROLLBACK');
                        return reject(err);
                    }
                    resolve();
                });
            });
        });
    }
    
    // 移除文章的所有关键词关联
    static removeAllFromPost(postId) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.run(
                'DELETE FROM post_keywords WHERE post_id = ?',
                [postId],
                function(err) {
                    if (err) {
                        return reject(err);
                    }
                    resolve();
                }
            );
        });
    }

    // 更新关键词
    static update(id, { name }) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.run(
                'UPDATE keywords SET name = ? WHERE id = ?',
                [name, id],
                function(err) {
                    if (err) {
                        return reject(err);
                    }
                    if (this.changes === 0) {
                        return reject(new Error('关键词不存在'));
                    }
                    resolve();
                }
            );
        });
    }

    // 删除关键词
    static delete(id) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            
            // 使用事务确保数据完整性
            db.run('BEGIN TRANSACTION', function(err) {
                if (err) {
                    return reject(err);
                }
                
                // 删除与文章的关联
                db.run('DELETE FROM post_keywords WHERE keyword_id = ?', [id], function(err) {
                    if (err) {
                        db.run('ROLLBACK');
                        return reject(err);
                    }
                    
                    // 删除关键词
                    db.run('DELETE FROM keywords WHERE id = ?', [id], function(err) {
                        if (err) {
                            db.run('ROLLBACK');
                            return reject(err);
                        }
                        
                        if (this.changes === 0) {
                            db.run('ROLLBACK');
                            return reject(new Error('关键词不存在'));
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
    }
}

module.exports = { Keyword };