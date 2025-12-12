const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 数据库文件路径
const dbPath = path.join(__dirname, 'blog.db');

// 连接数据库
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('无法连接到数据库:', err.message);
        return;
    }
    console.log('已成功连接到数据库。');

    // 添加status列
    db.run('ALTER TABLE posts ADD COLUMN status TEXT DEFAULT "published"', function(err) {
        if (err) {
            console.error('添加status列失败:', err.message);
        } else {
            console.log('status列已成功添加到posts表。');
        }

        // 关闭数据库连接
        db.close((err) => {
            if (err) {
                console.error('关闭数据库连接失败:', err.message);
            } else {
                console.log('数据库连接已关闭。');
            }
        });
    });
});