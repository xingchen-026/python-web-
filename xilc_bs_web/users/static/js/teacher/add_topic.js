// 确保DOM加载完成后执行JavaScript代码
document.addEventListener('DOMContentLoaded', function() {
    // 监听表单提交
    document.getElementById('add-topic-form').addEventListener('submit', function(e) {
        e.preventDefault();
        handleTopicSubmit(e);
    });
    
    // 监听添加按钮点击事件
    document.getElementById('add-topic-btn').addEventListener('click', function() {
        addTopicToList();
    });
});

// 添加课题输入行
function addTopicToList() {
    // 获取当前课题行数
    const container = document.getElementById('topic-inputs-container');
    const currentCount = container.children.length;
    const newIndex = currentCount + 1;
    
    // 创建新的课题输入行
    const topicRow = document.createElement('div');
    topicRow.className = 'form-row';
    topicRow.style.marginBottom = '12px';
    topicRow.dataset.index = newIndex;
    
    topicRow.innerHTML = `
        <div class="form-item" style="flex: 1; min-width: 0;">
            <input type="text" id="topic_name_${newIndex}" name="topics[${newIndex}][name]" placeholder="请输入课题名称" required style="width: 100%;">
        </div>
        <div class="form-item" style="flex: 0 0 auto; min-width: 120px;">
            <input type="number" id="max_students_${newIndex}" name="topics[${newIndex}][max_students]" placeholder="请输入最大带课人数" min="1" required style="width: 80px;">
        </div>
        <div class="form-item" style="display: flex; align-items: flex-end; flex: 0 0 auto;">
            <button type="button" class="btn btn-secondary delete-topic-btn" style="width: 40px; height: 40px; padding: 0; display: flex; align-items: center; justify-content: center; font-size: 18px;">×</button>
        </div>
    `;
    
    // 添加删除按钮的点击事件
    const deleteBtn = topicRow.querySelector('.delete-topic-btn');
    deleteBtn.addEventListener('click', function() {
        topicRow.remove();
        // 重新编号剩余的课题行
        reindexTopicRows();
    });
    
    // 将课题行添加到容器中
    container.appendChild(topicRow);
}

// 重新编号课题行
function reindexTopicRows() {
    const container = document.getElementById('topic-inputs-container');
    const topicRows = container.children;
    
    // 遍历所有课题行，重新编号
    for (let i = 0; i < topicRows.length; i++) {
        const row = topicRows[i];
        const newIndex = i + 1;
        
        // 更新行的data-index属性
        row.dataset.index = newIndex;
        
        // 更新输入框的ID和name属性
        const topicNameInput = row.querySelector('input[name$="[name]"]');
        const maxStudentsInput = row.querySelector('input[name$="[max_students]"]');
        
        if (topicNameInput) {
            topicNameInput.id = `topic_name_${newIndex}`;
            topicNameInput.name = `topics[${newIndex}][name]`;
        }
        
        if (maxStudentsInput) {
            maxStudentsInput.id = `max_students_${newIndex}`;
            maxStudentsInput.name = `topics[${newIndex}][max_students]`;
        }
    }
}

// 处理课题添加表单提交
function handleTopicSubmit(e) {
    const form = e.target;
    const formData = new FormData(form);
    const xhr = new XMLHttpRequest();
    
    // 显示加载动画
    showLoading();
    
    xhr.open('POST', form.action, true);
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    
    xhr.onload = function() {
        hideLoading();
        
        if (xhr.status >= 200 && xhr.status < 300) {
            const result = JSON.parse(xhr.responseText);
            
            if (result.success) {
                // 成功时直接清空表单和动态添加的课题行，不显示弹窗
                form.reset();
                // 清空动态添加的课题行
                document.getElementById('topic-inputs-container').innerHTML = '';
            } else {
                // 失败时显示弹窗
                showResultPopup(result);
            }
        } else {
            // 请求失败时显示弹窗
            showResultPopup({ success: false, message: '请求失败，请重试' });
        }
    };
    
    xhr.onerror = function() {
        hideLoading();
        // 网络错误时显示弹窗
        showResultPopup({ success: false, message: '网络错误，请重试' });
    };
    
    xhr.send(formData);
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
            // 点击模态框外部关闭时不执行回调，避免意外跳转
        }
    };
    
    // 显示弹窗
    resultModal.style.display = 'block';
}