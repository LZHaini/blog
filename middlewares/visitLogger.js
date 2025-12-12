const { Post } = require('../models/Post');

// 访问日志中间件
function visitLogger(req, res, next) {
    // 匹配文章详情页的路由
    const postMatch = req.path.match(/^\/post\/(\d+)$/);
    
    if (postMatch) {
        const postId = postMatch[1];
        
        // 获取用户IP地址 - 支持各种代理情况
        const ipAddress = (() => {
            // 从代理头获取IP
            if (req.headers['x-forwarded-for']) {
                // 可能是多个IP，取第一个
                return req.headers['x-forwarded-for'].split(',')[0].trim();
            } else if (req.headers['x-real-ip']) {
                return req.headers['x-real-ip'].trim();
            }
            // 直接从连接获取
            return req.connection.remoteAddress || 
                   req.socket.remoteAddress || 
                   req.connection.socket.remoteAddress || 
                   req.ip || 
                   '0.0.0.0';
        })();
        
        // 获取用户代理信息
        const userAgent = req.headers['user-agent'] || 'Unknown';
        
        // 异步记录访问日志，不阻塞请求
        // 使用setTimeout确保这是非阻塞操作
        setTimeout(async () => {
            try {
                // 并行执行两个操作
                await Promise.all([
                    // 增加浏览量
                    Post.incrementViewCount(postId).catch(err => {
                        console.error(`Failed to increment view count for post ${postId}:`, err);
                    }),
                    // 记录访问日志
                    Post.createVisitLog(postId, ipAddress, userAgent).catch(err => {
                        console.error(`Failed to create visit log for post ${postId}:`, err);
                    })
                ]);
            } catch (error) {
                console.error('Error in visit logging:', error);
                // 错误不影响用户体验，继续执行
            }
        }, 0);
    }
    
    // 立即继续处理请求，不等待日志记录
    next();
}

module.exports = visitLogger;