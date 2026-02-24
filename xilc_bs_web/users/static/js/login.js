// 页面加载完成后隐藏加载动画
window.addEventListener('DOMContentLoaded', function() {
    const pageLoader = document.getElementById('pageLoader');
    setTimeout(() => {
        pageLoader.classList.add('hidden');
    }, 500);

    // 获取DOM元素
    const loginForm = document.getElementById('loginForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const submitBtn = document.getElementById('submitBtn');
    const messageModal = document.getElementById('messageModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessage = document.getElementById('modalMessage');
    const modalCloseBtn = document.getElementById('modalCloseBtn');

    // 弹窗显示函数
    function showModal(title, message) {
        modalTitle.textContent = title;
        modalMessage.textContent = message;
        messageModal.classList.add('show');
    }

    // 弹窗隐藏函数
    function hideModal() {
        messageModal.classList.remove('show');
    }

    // 关闭弹窗事件
    modalCloseBtn.addEventListener('click', hideModal);
    messageModal.addEventListener('click', function(e) {
        if (e.target === messageModal) {
            hideModal();
        }
    });

    // 登录表单提交事件
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // 显示加载状态
        submitBtn.textContent = '登录中...';
        submitBtn.disabled = true;
        submitBtn.classList.add('loading');

        // 获取表单数据
        const formData = new FormData(loginForm);
        
        // 创建XMLHttpRequest对象
        const xhr = new XMLHttpRequest();
        
        // 配置请求
        xhr.open('POST', loginForm.action, true);
        
        // 设置请求头（CSRF令牌由Django表单自动处理）
        xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
        
        // 处理响应
        xhr.onload = function() {
            // 恢复按钮状态
            submitBtn.textContent = '登录';
            submitBtn.disabled = false;
            submitBtn.classList.remove('loading');
            
            if (xhr.status === 200) {
                // 解析JSON响应
                const response = JSON.parse(xhr.responseText);
                
                if (response.status === 'success') {
                    // 登录成功，跳转到相应页面
                    window.location.href = response.url;
                } else {
                    // 登录失败，显示弹窗并清空密码
                    showModal('登录失败', response.message);
                    passwordInput.value = '';
                }
            } else if (xhr.status === 400 || xhr.status === 401) {
                // 解析错误响应
                const response = JSON.parse(xhr.responseText);
                showModal('登录失败', response.message);
                passwordInput.value = '';
            } else {
                // 其他错误
                showModal('登录失败', '服务器错误，请稍后重试');
                passwordInput.value = '';
            }
        };
        
        // 处理网络错误
        xhr.onerror = function() {
            // 恢复按钮状态
            submitBtn.textContent = '登录';
            submitBtn.disabled = false;
            submitBtn.classList.remove('loading');
            
            showModal('登录失败', '网络错误，请检查您的网络连接');
            passwordInput.value = '';
        };
        
        // 发送请求
        xhr.send(formData);
    });
});