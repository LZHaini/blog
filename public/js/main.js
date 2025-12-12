document.addEventListener('DOMContentLoaded', function() {
    // 初始化主题
    initTheme();
    
    // 初始化背景
    initBackground();
    
    // 初始化设置面板
    initSettingsPanel();
    
    // 初始化打字机效果
    initTypewriter();
    
    // 初始化活动链接
    initActiveLinks();
});

// 初始化主题
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    applyTheme(savedTheme);
}

// 应用主题函数，提高兼容性和响应性
function applyTheme(theme) {
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
    
    // 更新所有主题按钮的状态
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.classList.remove('active');
        if ((theme === 'dark' && btn.textContent === '夜间') || 
            (theme === 'light' && btn.textContent === '白天')) {
            btn.classList.add('active');
        }
    });
    
    // 保存主题设置
    localStorage.setItem('theme', theme);
    
    // 触发主题切换事件，允许其他组件响应主题变化
    const themeChangeEvent = new CustomEvent('themeChanged', { detail: { theme } });
    document.dispatchEvent(themeChangeEvent);
}

// 初始化背景
function initBackground() {
    const savedBackground = localStorage.getItem('backgroundImage');
    if (savedBackground) {
        document.body.style.backgroundImage = `url('/images/${savedBackground}')`;
        document.querySelectorAll('.image-option').forEach(img => {
            if (img.src.includes(savedBackground)) {
                img.classList.add('selected');
            }
        });
    }
}

// 初始化设置面板
function initSettingsPanel() {
    const settingsBtn = document.querySelector('.settings-btn');
    const settingsDropdown = document.querySelector('.settings-dropdown');
    const themeBtns = document.querySelectorAll('.theme-btn');
    const imageOptions = document.querySelectorAll('.image-option');
    
    if (settingsBtn && settingsDropdown) {
        settingsBtn.addEventListener('click', function() {
            settingsDropdown.classList.toggle('show');
        });
        
        // 点击外部关闭设置面板
        document.addEventListener('click', function(event) {
            if (!settingsBtn.contains(event.target) && !settingsDropdown.contains(event.target)) {
                settingsDropdown.classList.remove('show');
            }
        });
    }
    
    // 主题切换 - 优化兼容性和性能
    themeBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const theme = this.textContent === '夜间' ? 'dark' : 'light';
            applyTheme(theme);
        });
    });
    
    // 监听主题变化事件，用于同步不同页面的主题状态
    document.addEventListener('themeChanged', function(e) {
        const theme = e.detail.theme;
        console.log('主题已切换为:', theme);
    });
    
    // 背景切换 - 优化与夜间模式的兼容性
    imageOptions.forEach(img => {
        img.addEventListener('click', function() {
            imageOptions.forEach(i => i.classList.remove('selected'));
            this.classList.add('selected');
            
            const imageName = this.src.split('/').pop();
            document.body.style.backgroundImage = `url('/images/${imageName}')`;
            localStorage.setItem('backgroundImage', imageName);
        });
    });
}

// 打字机效果
function initTypewriter() {
    const quoteElement = document.querySelector('.quote-text');
    if (!quoteElement || !quoteElement.textContent.trim()) return;
    
    const quote = quoteElement.textContent;
    quoteElement.textContent = '';
    
    let index = 0;
    const typeSpeed = 50; // 打字速度（毫秒）
    
    function typeWriter() {
        if (index < quote.length) {
            quoteElement.textContent += quote.charAt(index);
            index++;
            setTimeout(typeWriter, typeSpeed);
        }
    }
    
    // 开始打字
    setTimeout(typeWriter, 500);
}

// 初始化活动链接
function initActiveLinks() {
    const currentPath = window.location.pathname;
    const categoryLinks = document.querySelectorAll('.category-item a');
    
    categoryLinks.forEach(link => {
        const linkPath = new URL(link.href).pathname;
        const linkCategory = new URL(link.href).searchParams.get('category');
        const currentCategory = new URL(window.location.href).searchParams.get('category');
        
        if (linkPath === currentPath && (!linkCategory || linkCategory === currentCategory)) {
            link.classList.add('active');
        }
    });
    
    // 分页链接激活状态
    const paginationLinks = document.querySelectorAll('.pagination a');
    paginationLinks.forEach(link => {
        if (link.href === window.location.href) {
            link.classList.add('active');
        }
    });
}

// 搜索功能增强
function enhanceSearch() {
    const searchForm = document.querySelector('.search-form');
    const searchInput = document.querySelector('.search-input');
    
    if (searchForm && searchInput) {
        searchForm.addEventListener('submit', function(e) {
            if (!searchInput.value.trim()) {
                e.preventDefault();
                alert('请输入搜索关键词');
            }
        });
        
        // 按Enter键搜索
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && !this.value.trim()) {
                e.preventDefault();
                alert('请输入搜索关键词');
            }
        });
    }
}

// 图片预览功能
function initImagePreview() {
    const postImages = document.querySelectorAll('.post-detail-content img');
    
    postImages.forEach(img => {
        img.style.cursor = 'pointer';
        img.addEventListener('click', function() {
            // 简单的图片预览功能
            const viewer = window.open('', '_blank');
            viewer.document.write(`<img src="${this.src}" style="max-width: 100%; max-height: 100vh; margin: auto; display: block;">`);
            viewer.document.title = '图片预览';
        });
    });
}

// 懒加载图片
function initLazyLoad() {
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const image = entry.target;
                    if (image.dataset.src) {
                        image.src = image.dataset.src;
                        image.removeAttribute('data-src');
                    }
                    observer.unobserve(image);
                }
            });
        });
        
        document.querySelectorAll('img[data-src]').forEach(img => {
            imageObserver.observe(img);
        });
    }
}

// 函数不需要导出，因为它们在DOMContentLoaded中已经初始化