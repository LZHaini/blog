const { getDb } = require('../db/database');

class Log {
    // 获取最近的访问日志
    static async getRecentLogs(page = 1, pageSize = 20, filters = {}) {
        return new Promise((resolve, reject) => {
            const db = getDb();
            const offset = (page - 1) * pageSize;
            
            // 构建基础查询
            let query = `
                SELECT vl.*, p.title as post_title 
                FROM visit_logs vl
                LEFT JOIN posts p ON vl.post_id = p.id
            `;
            let countQuery = 'SELECT COUNT(*) as count FROM visit_logs vl';
            
            // 构建查询条件
            const conditions = [];
            const params = [];
            const countParams = [];
            
            // 添加筛选条件
            if (filters.start_date) {
                conditions.push('date(vl.created_at) >= ?');
                params.push(filters.start_date);
                countParams.push(filters.start_date);
            }
            
            if (filters.end_date) {
                conditions.push('date(vl.created_at) <= ?');
                params.push(filters.end_date);
                countParams.push(filters.end_date);
            }
            
            if (filters.post_id) {
                conditions.push('vl.post_id = ?');
                params.push(filters.post_id);
                countParams.push(filters.post_id);
            }
            
            if (filters.ip_address) {
                conditions.push('vl.ip_address = ?');
                params.push(filters.ip_address);
                countParams.push(filters.ip_address);
            }
            
            // 添加WHERE子句
            if (conditions.length > 0) {
                const whereClause = ' WHERE ' + conditions.join(' AND ');
                query += whereClause;
                countQuery += whereClause;
            }
            
            // 添加排序和分页
            query += ' ORDER BY vl.created_at DESC LIMIT ? OFFSET ?';
            params.push(pageSize, offset);
            
            // 先获取总数
            db.get(countQuery, countParams, (countErr, countResult) => {
                if (countErr) {
                    return reject(countErr);
                }
                
                const total = countResult.count || 0;
                
                // 再获取日志列表
                db.all(query, params, (err, logs) => {
                    if (err) {
                        return reject(err);
                    }
                    
                    resolve({
                        logs,
                        page,
                        pageSize,
                        total,
                        totalPages: Math.ceil(total / pageSize)
                    });
                });
            });
        });
    }
    
    // 获取访问统计
    static async getVisitStats() {
        return new Promise((resolve, reject) => {
            const db = getDb();
            
            // 定义今日日期
            const today = new Date().toISOString().split('T')[0];
            
            // 查询总访问量
            db.get('SELECT COUNT(*) as total_visits FROM visit_logs', (err1, totalResult) => {
                if (err1) return reject(err1);
                
                // 查询今日访问量
                db.get('SELECT COUNT(*) as today_visits FROM visit_logs WHERE date(created_at) = ?', [today], (err2, todayResult) => {
                    if (err2) return reject(err2);
                    
                    // 查询独立IP数
                    db.get('SELECT COUNT(DISTINCT ip_address) as unique_ips FROM visit_logs', (err3, ipResult) => {
                        if (err3) return reject(err3);
                        
                        // 查询平均访问时长（如果有记录）
                        db.get('SELECT AVG(visit_duration) as avg_duration FROM visit_logs WHERE visit_duration IS NOT NULL', (err4, durationResult) => {
                            if (err4) return reject(err4);
                            
                            resolve({
                                totalVisits: totalResult.total_visits || 0,
                                todayVisits: todayResult.today_visits || 0,
                                uniqueIPs: ipResult.unique_ips || 0,
                                avgDuration: Math.round(durationResult.avg_duration || 0)
                            });
                        });
                    });
                });
            });
        });
    }
}

module.exports = Log;