function errorHandler(err, req, res, next) {
    console.error('Error:', err);
    
    // 设置默认状态码和错误信息
    const statusCode = err.statusCode || 500;
    const message = err.message || '服务器内部错误';
    
    // 返回错误响应
    res.status(statusCode).render('error', {
        statusCode,
        message,
        isProduction: process.env.NODE_ENV === 'production',
        error: process.env.NODE_ENV !== 'production' ? err : null
    });
}

module.exports = errorHandler;