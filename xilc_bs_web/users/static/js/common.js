// 显示加载动画
function showLoading() {
    let loading = document.getElementById('loading');
    if (!loading) {
        loading = document.createElement('div');
        loading.id = 'loading';
        loading.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
            font-size: 18px;
            color: white;
        `;
        loading.innerHTML = '<div>正在处理，请稍候...</div>';
        document.body.appendChild(loading);
    }
    loading.style.display = 'flex';
}

// 隐藏加载动画
function hideLoading() {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.style.display = 'none';
    }
}

// 显示结果弹窗
function showResultPopup(result, callback) {
    // 获取弹窗元素
    const resultModal = document.getElementById('resultModal');
    const resultTitle = document.getElementById('resultTitle');
    const resultMessage = document.getElementById('resultMessage');
    const resultCloseBtn = document.getElementById('resultCloseBtn');
    
    // 添加空值检查，防止TypeError
    if (!resultModal || !resultTitle || !resultMessage || !resultCloseBtn) {
        console.error('无法找到弹窗元素');
        // 如果无法找到弹窗元素，使用alert替代
        alert(result.message);
        if (callback) {
            callback();
        }
        return;
    }
    
    // 设置弹窗标题
    resultTitle.textContent = result.success ? '操作成功' : '操作失败';
    resultTitle.style.color = result.success ? '#67c23a' : '#f56c6c';
    
    // 设置弹窗消息
    resultMessage.textContent = result.message;
    
    // 设置关闭按钮点击事件
    resultCloseBtn.onclick = function() {
        resultModal.style.display = 'none';
        // 如果有回调函数，执行回调
        if (callback) {
            callback();
        }
    };
    
    // 点击模态框外部关闭弹窗
    resultModal.onclick = function(e) {
        if (e.target === resultModal) {
            resultModal.style.display = 'none';
            // 如果有回调函数，执行回调
            if (callback) {
                callback();
            }
        }
    };
    
    // 显示弹窗
    resultModal.style.display = 'block';
}

// 获取CSRF Token
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            // Does this cookie string begin with the name we want?
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}
