const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 连接数据库
const dbPath = path.join(__dirname, 'blog.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // 添加excerpt列
    db.run(`ALTER TABLE posts ADD COLUMN excerpt TEXT DEFAULT ''`, (err) => {
        if (err) {
            console.error('添加excerpt列失败:', err.message);
        } else {
            console.log('成功添加excerpt列');
        }
    });
    
    // 添加image列
    db.run(`ALTER TABLE posts ADD COLUMN image TEXT DEFAULT ''`, (err) => {
        if (err) {
            console.error('添加image列失败:', err.message);
        } else {
            console.log('成功添加image列');
        }
    });
    
    // 为现有记录设置默认摘要
    db.run(`UPDATE posts SET excerpt = substr(content, 1, 200) WHERE excerpt = ''`, (err) => {
        if (err) {
            console.error('设置默认摘要失败:', err.message);
        } else {
            console.log('成功为现有记录设置默认摘要');
        }
    });
});

db.close((err) => {
    if (err) {
        console.error('关闭数据库连接失败:', err.message);
    } else {
        console.log('数据库连接已关闭');
    }
});