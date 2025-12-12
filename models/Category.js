const { getDb } = require('../db/database');

class Category {
    static getAll() {
        return new Promise((resolve, reject) => {
            const db = getDb();
            // 优化的分类查询SQL，提高性能
            const sql = `
                SELECT 
                    a.id,
                    a.name, 
                    a.created_at, 
                    COUNT(b.category_id) AS post_count 
                FROM 
                    categories a 
                LEFT JOIN 
                    posts b ON a.id = b.category_id 
                GROUP BY 
                    a.id, a.name, a.created_at 
                ORDER BY 
                    a.id;
            `;
            db.all(sql, (err, rows) => {
                if (err) {
                    console.error('获取分类列表失败:', err);
                    return reject(err);
                }
                resolve(rows);
            });
        });
    }

    static getById(id) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.get('SELECT * FROM categories WHERE id = ?', [id], (err, row) => {
                if (err) {
                    return reject(err);
                }
                resolve(row);
            });
        });
    }

    static getByName(name) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.get('SELECT * FROM categories WHERE name = ?', [name], (err, row) => {
                if (err) {
                    return reject(err);
                }
                resolve(row);
            });
        });
    }

    static create({ name }) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.run(
                'INSERT INTO categories (name, created_at) VALUES (?, datetime("now"))',
                [name],
                function(err) {
                    if (err) {
                        return reject(err);
                    }
                    resolve(this.lastID);
                }
            );
        });
    }

    // 更新分类
    static update(id, { name }) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.run(
                'UPDATE categories SET name = ? WHERE id = ?',
                [name, id],
                function(err) {
                    if (err) {
                        return reject(err);
                    }
                    if (this.changes === 0) {
                        return reject(new Error('分类不存在'));
                    }
                    resolve();
                }
            );
        });
    }

    // 删除分类
    static delete(id) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            db.run(
                'DELETE FROM categories WHERE id = ?',
                [id],
                function(err) {
                    if (err) {
                        return reject(err);
                    }
                    if (this.changes === 0) {
                        return reject(new Error('分类不存在'));
                    }
                    resolve();
                }
            );
        });
    }
}

module.exports = { Category };