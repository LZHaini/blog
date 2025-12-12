const crypto = require('crypto');

// API密钥，实际应用中应该从环境变量或配置文件中读取
const API_KEY = '2ws4d-8125-rfb-gfdd74-tgvdsx';

/**
 * API身份验证中间件
 * 简化为只验证key
 */
const apiAuth = (req, res, next) => {
    try {
        // 支持两种格式的请求头：X-Key 和 key
        const key = req.headers['x-key'] || req.headers.key;
        
        // 检查必要的请求头
        if (!key) {
            return res.status(401).json({
                success: false,
                message: '缺少API密钥'
            });
        }
        
        // 验证密钥是否正确（直接比较哈希值）
        const expectedKey = crypto.createHash('sha256')
            .update(API_KEY)
            .digest('hex');
            
        if (key !== expectedKey) {
            return res.status(401).json({
                success: false,
                message: '无效的密钥'
            });
        }
        
        // 认证成功，继续处理请求
        next();
    } catch (error) {
        console.error('认证错误:', error);
        res.status(500).json({
            success: false,
            message: '认证过程中发生错误'
        });
    }
};

/**
 * 生成API请求的密钥
 * 用于客户端生成有效的认证参数
 */
const generateApiAuth = () => {
    const key = crypto.createHash('sha256')
        .update(API_KEY)
        .digest('hex');
    
    return { key };
};

module.exports = {
    apiAuth,
    generateApiAuth,
    API_KEY // 导出API_KEY用于管理后台的认证
};