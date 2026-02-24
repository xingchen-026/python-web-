// 确保DOM加载完成后执行JavaScript代码
document.addEventListener('DOMContentLoaded', function() {
    // 监听删除按钮点击事件
    document.querySelectorAll('.delete-topic-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation(); // 阻止事件冒泡，避免触发列表项点击
            const topicId = this.dataset.topicId;
            const topicName = this.dataset.topicName;
            showDeleteConfirm(topicId, topicName);
        });
    });
});

// 显示删除确认对话框
function showDeleteConfirm(topicId, topicName) {
    const modal = document.getElementById('deleteConfirmModal');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    const cancelBtn = document.getElementById('cancelDeleteBtn');
    const modalTitle = document.getElementById('deleteModalTitle');
    const modalMessage = document.getElementById('deleteModalMessage');
    
    // 设置对话框内容
    modalTitle.textContent = '删除课题确认';
    modalMessage.textContent = `确定要删除课题"${topicName}"吗？删除后不可恢复。`;
    
    // 显示对话框
    modal.style.display = 'block';
    
    // 设置确认按钮点击事件
    confirmBtn.onclick = function() {
        // 发送删除请求
        deleteTopic(topicId);
        modal.style.display = 'none';
    };
    
    // 设置取消按钮点击事件
    cancelBtn.onclick = function() {
        modal.style.display = 'none';
    };
    
    // 点击模态框外部关闭对话框
    modal.onclick = function(e) {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    };
}

// 发送课题删除请求
function deleteTopic(topicId) {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/users/delete_topic/${topicId}/`, true);
    xhr.setRequestHeader('X-CSRFToken', getCookie('csrftoken'));
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    
    // 显示加载动画
    showLoading();
    
    xhr.onload = function() {
        hideLoading();
        
        if (xhr.status >= 200 && xhr.status < 300) {
            const result = JSON.parse(xhr.responseText);
            
            if (result.success) {
                // 成功时直接刷新页面，不显示弹窗
                window.location.reload();
            } else {
                // 失败时显示弹窗
                showResultPopup(result);
            }
        } else {
            // 请求失败时显示弹窗
            showResultPopup({ success: false, message: '删除失败，请重试' });
        }
    };
    
    xhr.onerror = function() {
        hideLoading();
        // 网络错误时显示弹窗
        showResultPopup({ success: false, message: '网络错误，请重试' });
    };
    
    xhr.send();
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

// 课题筛选函数
function filterTopics() {
    // 获取筛选值
    const isFinished = document.getElementById('is_finished_filter').value;
    
    // 构建新的URL
    const url = new URL(window.location.href);
    
    // 更新或移除筛选参数
    if (isFinished) {
        url.searchParams.set('is_finished', isFinished);
    } else {
        url.searchParams.delete('is_finished');
    }
    
    // 刷新页面
    window.location.href = url.toString();
}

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
