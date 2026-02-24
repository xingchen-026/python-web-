// 毕设提交页面JavaScript

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    const uploadForm = document.getElementById('upload-form');
    const uploadBtn = document.getElementById('upload-btn');
    const progressBar = document.getElementById('progress-bar');
    const progress = document.getElementById('progress');
    const uploadResult = document.getElementById('upload-result');
    const gradDesignFile = document.getElementById('grad_design_file');
    const gradDesignContainer = document.getElementById('grad_design_container');
    const thesisFile = document.getElementById('thesis_file');
    const thesisContainer = document.getElementById('thesis_container');
    
    // 显示文件信息函数
    function showFileInfo(input, container, icon) {
        const fileSelectArea = container.querySelector('.file-select-area');
        const fileSelectedArea = container.querySelector('.file-selected-area');
        const fileName = container.querySelector('.file-name');
        const filePath = container.querySelector('.file-path');
        const fileIcon = container.querySelector('.file-icon');
        
        if (input.files.length > 0) {
            const file = input.files[0];
            fileSelectArea.style.display = 'none';
            fileSelectedArea.style.display = 'block';
            fileName.textContent = file.name;
            filePath.textContent = file.path || file.name; // 使用file.path获取本地路径，如果不支持则使用文件名
            fileIcon.textContent = icon;
            
            // 更改容器样式
            container.style.backgroundColor = '#e8f4f8';
            container.style.borderColor = '#667eea';
        } else {
            // 重置状态
            fileSelectArea.style.display = 'block';
            fileSelectedArea.style.display = 'none';
            container.style.backgroundColor = '#f9f9f9';
            container.style.borderColor = '#ddd';
        }
    }
    
    // 监听毕设作品文件选择
    gradDesignFile.addEventListener('change', function() {
        showFileInfo(this, gradDesignContainer, '📁');
    });
    
    // 监听论文文件选择
    thesisFile.addEventListener('change', function() {
        showFileInfo(this, thesisContainer, '📄');
    });
    
    // 监听表单提交
    uploadForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = new FormData(this);
        
        // 显示加载状态
        uploadBtn.textContent = '提交中...';
        uploadBtn.disabled = true;
        progressBar.style.display = 'block';
        progress.style.width = '0%';
        uploadResult.style.display = 'none';
        
        // 发送AJAX请求
        const xhr = new XMLHttpRequest();
        
        // 监听上传进度
        xhr.upload.addEventListener('progress', function(e) {
            if (e.lengthComputable) {
                const percentComplete = (e.loaded / e.total) * 100;
                progress.style.width = percentComplete + '%';
            }
        });
        
        // 监听请求完成
        xhr.addEventListener('load', function() {
            // 恢复按钮状态
            uploadBtn.textContent = '提交';
            uploadBtn.disabled = false;
            progressBar.style.display = 'none';
            
            // 处理响应
            try {
                const response = JSON.parse(xhr.responseText);
                if (response.success) {
                    uploadResult.className = 'upload-result success';
                    uploadResult.textContent = response.message;
                    uploadResult.style.display = 'block';
                    
                    // 刷新页面，显示已上传文件
                    setTimeout(function() {
                        window.location.reload();
                    }, 1500);
                } else {
                    uploadResult.className = 'upload-result error';
                    uploadResult.textContent = response.message;
                    uploadResult.style.display = 'block';
                }
            } catch (error) {
                uploadResult.className = 'upload-result error';
                uploadResult.textContent = '提交失败：服务器响应错误';
                uploadResult.style.display = 'block';
            }
        });
        
        // 监听请求错误
        xhr.addEventListener('error', function() {
            // 恢复按钮状态
            uploadBtn.textContent = '提交';
            uploadBtn.disabled = false;
            progressBar.style.display = 'none';
            
            uploadResult.className = 'upload-result error';
            uploadResult.textContent = '提交失败：网络错误';
            uploadResult.style.display = 'block';
        });
        
        // 发送请求
        xhr.open('POST', uploadForm.action);
        xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
        xhr.setRequestHeader('X-CSRFToken', getCSRFToken());
        xhr.send(formData);
    });
    
    // 获取CSRF令牌函数
    function getCSRFToken() {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.startsWith('csrftoken=')) {
                return cookie.substring('csrftoken='.length, cookie.length);
            }
        }
        return '';
    }
});