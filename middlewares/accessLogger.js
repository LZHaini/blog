const fs = require('fs');
const path = require('path');

// 详细访问日志中间件，模拟Nginx日志格式
function accessLogger(req, res, next) {
    // 请求开始时间
    const startTime = Date.now();
    
    // 获取客户端IP地址
    const getClientIp = (req) => {
        return req.headers['x-forwarded-for']?.split(',')[0].trim() ||
               req.headers['x-real-ip']?.trim() ||
               req.connection.remoteAddress ||
               req.socket.remoteAddress ||
               req.connection.socket.remoteAddress ||
               req.ip ||
               '0.0.0.0';
    };
    
    const clientIp = getClientIp(req);
    const method = req.method;
    const url = req.originalUrl || req.url;
    const httpVersion = req.httpVersion;
    const userAgent = req.headers['user-agent'] || '-';
    const referer = req.headers['referer'] || req.headers['referrer'] || '-';
    const host = req.headers['host'] || '-';
    const contentType = req.headers['content-type'] || '-';
    
    // 拦截响应结束事件
    const originalEnd = res.end;
    res.end = function(chunk, encoding, callback) {
        // 计算响应时间
        const responseTime = Date.now() - startTime;
        
        // 获取状态码和响应大小
        const statusCode = res.statusCode;
        const contentLength = res.getHeader('content-length') || '-';
        
        // 构建Nginx风格的日志格式
        // 格式: $remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent "$http_referer" "$http_user_agent" "$http_x_forwarded_for" $request_time $host $content_type
        const timestamp = new Date().toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
            timeZone: 'Asia/Shanghai'
        }).replace(/\//g, '/');
        
        const logLine = `${clientIp} - - [${timestamp}] "${method} ${url} HTTP/${httpVersion}" ${statusCode} ${contentLength} "${referer}" "${userAgent}" "${req.headers['x-forwarded-for'] || '-'}" ${responseTime}ms ${host} "${contentType}"`;
        
        // 写入日志文件
        const logFilePath = path.join(__dirname, '../laccess.log');
        fs.appendFile(logFilePath, logLine + '\n', (err) => {
            if (err) {
                console.error('Error writing to access log:', err);
            }
        });
        
        // 调用原始的end方法
        return originalEnd.call(this, chunk, encoding, callback);
    };
    
    next();
}

module.exports = accessLogger;