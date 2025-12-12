const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// 数据库文件路径
const dbPath = path.join(__dirname, 'blog.db');
const sqlPath = path.join(__dirname, 'init.sql');

// 创建数据库连接
let db = null;

// 初始化数据库
function initDatabase() {
    return new Promise((resolve, reject) => {
        // 检查数据库文件是否存在
        const dbExists = fs.existsSync(dbPath);
        
        // 创建数据库连接
        db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
            if (err) {
                console.error('Error connecting to database:', err.message);
                return reject(err);
            }
            console.log('Connected to SQLite database.');
            
            // 如果数据库不存在，执行初始化脚本
            if (!dbExists) {
                const sql = fs.readFileSync(sqlPath, 'utf8');
                db.exec(sql, (err) => {
                    if (err) {
                        console.error('Error executing initialization SQL:', err.message);
                        return reject(err);
                    }
                    console.log('Database initialized successfully.');
                    resolve(db);
                });
            } else {
                resolve(db);
            }
        });
        
        // 监听错误
        db.on('error', (err) => {
            console.error('Database error:', err.message);
        });
    });
}

// 获取数据库连接
function getDb() {
    if (!db) {
        throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return db;
}

// 关闭数据库连接
function closeDb() {
    if (db) {
        return new Promise((resolve, reject) => {
            db.close((err) => {
                if (err) {
                    console.error('Error closing database:', err.message);
                    return reject(err);
                }
                console.log('Database connection closed.');
                db = null;
                resolve();
            });
        });
    }
    return Promise.resolve();
}

module.exports = {
    initDatabase,
    getDb,
    closeDb
};